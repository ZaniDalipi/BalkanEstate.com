import { validateEmail } from '@/src/shared/utils/validation';

/** The rules of the invoice forms. The server checks the same again. */
export type Problem = 'required' | 'email' | 'iban' | 'swift' | 'amount' | 'tooMuch' | 'percent' | 'days' | 'date' | 'short' | 'tooLong' | 'refused';
export type Check = (value: string) => Problem | null;
export type Problems<K extends string = string> = Partial<Record<K, Problem>>;

/** An empty field is fine, a filled one is checked. */
export const optional = (check: Check = () => null): Check => (value) => (value.trim() ? check(value) : null);
const required = (check: Check = () => null): Check => (value) => (value.trim() ? check(value) : 'required');
const upTo = (max: number): Check => (value) => (value.trim().length > max ? 'tooLong' : null);
const wholeFrom = (min: number, max: number, problem: Problem): Check => (value) =>
  (/^\d+$/.test(value.trim()) && Number(value) >= min && Number(value) <= max ? null : problem);

/** "25", "25.50" or "25,50". */
export const readAmount = (value: string): number | null => {
  const text = value.trim().replace(',', '.');
  return /^\d+(\.\d{1,2})?$/.test(text) ? Number(text) : null;
};
const amountUpTo = (max: number): Check => (value) => {
  const amount = readAmount(value);
  if (amount === null || amount <= 0) return 'amount';
  return amount > max ? 'tooMuch' : null;
};

/** The check digits of every IBAN find a wrong or swapped digit. */
export const isIban = (raw: string): boolean => {
  const iban = raw.replace(/\s+/g, '').toUpperCase();
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(iban)) return false;
  const digits = `${iban.slice(4)}${iban.slice(0, 4)}`.replace(/[A-Z]/g, (letter) => String(letter.charCodeAt(0) - 55));
  return [...digits].reduce((rest, digit) => (rest * 10 + Number(digit)) % 97, 0) === 1;
};

export const today = (now = new Date()): string => {
  const two = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
};
const DAY = 86_400_000;
export const yearAgo = (now = new Date()): string => today(new Date(now.getTime() - 365 * DAY));
const pastDay: Check = (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value) && value <= today() && value >= yearAgo() ? null : 'date');
const isEmail: Check = (value) => (validateEmail(value).isValid ? null : 'email');

const MAX_AMOUNT = 100_000;

export const CUSTOMER_CHECKS = { name: required(upTo(120)), email: required(isEmail) };
export const INVOICE_CHECKS = {
  ...CUSTOMER_CHECKS, company: optional(upTo(120)), address: optional(upTo(200)), country: optional(upTo(60)), taxNumber: optional(upTo(40)),
  productId: required(), amount: required(amountUpTo(MAX_AMOUNT)), dueDays: required(wholeFrom(1, 90, 'days')), paidOn: required(pastDay), paymentReference: optional(upTo(80)),
  note: optional(upTo(500)), message: optional(upTo(1000)),
};
export const PAID_CHECKS = { paidOn: INVOICE_CHECKS.paidOn, paymentReference: INVOICE_CHECKS.paymentReference, message: INVOICE_CHECKS.message };
export const MESSAGE_CHECKS = { message: INVOICE_CHECKS.message };
export const FREE_CODE_CHECKS = { ...CUSTOMER_CHECKS, productId: required(), validDays: required(wholeFrom(1, 365, 'days')), message: INVOICE_CHECKS.message };
export const refundChecks = (paid: number) => ({ amount: required(amountUpTo(paid)), reason: required((value) => (value.trim().length < 3 ? 'short' : upTo(300)(value))) });
export const SELLER_CHECKS = {
  companyName: required(upTo(120)), address: required(upTo(200)), country: required(upTo(60)), registrationNumber: optional(upTo(40)), taxNumber: optional(upTo(40)),
  email: required(isEmail), phone: optional(upTo(40)), bankName: required(upTo(80)), accountHolder: required(upTo(120)),
  iban: required((value) => (isIban(value) ? null : 'iban')),
  swift: optional((value) => (/^[A-Za-z]{6}[A-Za-z0-9]{2}([A-Za-z0-9]{3})?$/.test(value.trim()) ? null : 'swift')),
  vatRate: required((value) => { const rate = readAmount(value); return rate !== null && rate <= 30 ? null : 'percent'; }), footer: optional(upTo(300)),
};

export const problemsWith = <K extends string>(values: Record<K, string>, checks: Partial<Record<K, Check>>): Problems<K> => {
  const found: Problems<K> = {};
  for (const key of Object.keys(checks) as K[]) {
    const problem = checks[key]?.(values[key]);
    if (problem) found[key] = problem;
  }
  return found;
};

/** What was typed, without the empty fields: those are left out of a request. */
export const filledIn = (values: Record<string, string>): Record<string, string> =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]).filter(([, value]) => value));
