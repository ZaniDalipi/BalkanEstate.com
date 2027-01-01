import { bad, date, email, flag, good, integer, number, optional, text, type Reader } from '../../../shared/validation';
import { isIban, plainIban } from './iban';

/** What staff may enter. The page checks the same, this is what counts. */

const DAY = 86_400_000;
const line = (max: number) => text({ max, pattern: /^[^\r\n\t]+$/ });
const planId = text({ max: 100, pattern: /^[A-Za-z0-9_-]+$/ });
const amount = number({ min: 0.01, max: 100_000, maxDecimals: 2 });
/** A few lines to the customer, above the text of the email. */
const message = optional(text({ max: 1000 }));
const iban: Reader<string> = (raw) => (typeof raw === 'string' && isIban(raw) ? good(plainIban(raw)) : bad('is not a valid IBAN'));

/** A payment can arrive "tomorrow" where the staff sits, never later. */
const paidDay = (now: Date) => date({ min: new Date(now.getTime() - 366 * DAY), max: new Date(now.getTime() + DAY) });

export const sellerShape = {
  companyName: line(120), address: line(200), country: line(60), registrationNumber: optional(line(40)), taxNumber: optional(line(40)),
  email: email(), phone: optional(line(40)), bankName: line(80), accountHolder: line(120), iban,
  swift: optional(text({ max: 11, pattern: /^[A-Za-z]{6}[A-Za-z0-9]{2}([A-Za-z0-9]{3})?$/ })),
  vatRate: number({ min: 0, max: 30, maxDecimals: 2 }), footer: optional(text({ max: 300 })),
};

export const newInvoiceShape = (now: Date) => ({
  name: line(120), email: email(), company: optional(line(120)), address: optional(line(200)), country: optional(line(60)), taxNumber: optional(line(40)),
  productId: planId, amount: optional(amount), dueDays: optional(integer({ min: 1, max: 90 })), note: optional(text({ max: 500 })),
  /** Set when the money has already arrived. */
  paidOn: optional(paidDay(now)), paymentReference: optional(line(80)), send: optional(flag()), message,
});

export const paidShape = (now: Date) => ({ paidOn: paidDay(now), paymentReference: optional(line(80)), send: optional(flag()), message });
export const sendShape = { message };
export const refundShape = { amount: optional(amount), reason: text({ min: 3, max: 300 }), send: optional(flag()), outsidePolicy: optional(flag()) };
export const freeCodeShape = { name: line(120), email: email(), productId: planId, validDays: optional(integer({ min: 1, max: 365 })), send: optional(flag()), message };
