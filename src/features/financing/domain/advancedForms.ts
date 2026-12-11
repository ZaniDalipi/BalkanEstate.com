import { parseLocaleNumber } from './numberParsing';
import { EXPENSE_IDS, type ExpenseId, type ExpenseItem, type ExpenseTiming } from './expenses';
import type { ExtraPayments, ExtraStrategy } from './amortization';
import type { FieldError } from './validation';

/** An optional amount field: empty means 0, anything else must be a number ≥ 0. */
export function optionalAmount(raw: string, kind: 'amount' | 'rate' = 'amount'): { ok: true; value: number } | { ok: false; error: FieldError } {
  if (raw.trim() === '') return { ok: true, value: 0 };
  const v = parseLocaleNumber(raw, kind);
  if (v === null) return { ok: false, error: 'notANumber' };
  if (v < 0) return { ok: false, error: 'negative' };
  return { ok: true, value: v };
}

export interface ExpenseFormRow {
  id: ExpenseId;
  enabled: boolean;
  text: string;
  unit: 'eur' | 'pct';
  timing: ExpenseTiming;
}

export function defaultExpenseRows(): ExpenseFormRow[] {
  return EXPENSE_IDS.map((id) => ({
    id, enabled: false, text: '', unit: 'eur',
    timing: id === 'propertyInsurance' || id === 'lifeInsurance' ? 'annual' : 'upfront',
  }));
}

/** Percentages of insurance and bank fees refer to the loan; the rest to the price. */
const LOAN_BASED: ReadonlySet<ExpenseId> = new Set(['mortgageRegistration', 'bankProcessing', 'lifeInsurance']);

export function expensesFromForm(rows: ExpenseFormRow[]): { items: ExpenseItem[]; errors: Partial<Record<ExpenseId, FieldError>> } {
  const errors: Partial<Record<ExpenseId, FieldError>> = {};
  const items = rows.map((row): ExpenseItem => {
    const parsed = optionalAmount(row.text, row.unit === 'pct' ? 'rate' : 'amount');
    let value = parsed.ok ? parsed.value : 0;
    if (parsed.ok === false && row.enabled) errors[row.id] = parsed.error;
    if (row.unit === 'pct' && value > 100) {
      if (row.enabled) errors[row.id] = 'percentAbove100';
      value = 0;
    }
    return {
      id: row.id,
      enabled: row.enabled,
      timing: row.timing,
      amount: row.unit === 'pct'
        ? { kind: 'percent', pct: value, base: LOAN_BASED.has(row.id) ? 'loan' : 'price' }
        : { kind: 'fixed', eur: value },
    };
  });
  return { items, errors };
}

export interface ExtrasForm {
  monthly: string;
  annual: string;
  oneTime: string;
  /** Year in which the one-time payment is made, 1-based. */
  oneTimeYear: string;
  feePct: string;
  strategy: ExtraStrategy;
}

export const EMPTY_EXTRAS: ExtrasForm = { monthly: '', annual: '', oneTime: '', oneTimeYear: '5', feePct: '', strategy: 'reduceTerm' };

export type ExtrasErrors = Partial<Record<'monthly' | 'annual' | 'oneTime' | 'oneTimeYear' | 'feePct', FieldError>>;

export function extrasFromForm(form: ExtrasForm, months: number): { ok: true; value: ExtraPayments; any: boolean } | { ok: false; errors: ExtrasErrors } {
  const monthly = optionalAmount(form.monthly);
  const annual = optionalAmount(form.annual);
  const oneTime = optionalAmount(form.oneTime);
  const fee = optionalAmount(form.feePct, 'rate');
  const year = parseLocaleNumber(form.oneTimeYear, 'integer');
  const errors: ExtrasErrors = {};
  if (monthly.ok === false) errors.monthly = monthly.error;
  if (annual.ok === false) errors.annual = annual.error;
  if (oneTime.ok === false) errors.oneTime = oneTime.error;
  if (fee.ok === false) errors.feePct = fee.error;
  else if (fee.value > 100) errors.feePct = 'percentAbove100';
  const years = Math.ceil(months / 12);
  if (oneTime.ok && oneTime.value > 0 && (year === null || !Number.isInteger(year) || year < 1 || year > years)) {
    errors.oneTimeYear = 'yearsRange';
  }
  if (!(monthly.ok && annual.ok && oneTime.ok && fee.ok) || Object.keys(errors).length > 0) return { ok: false, errors };
  const month = Math.min(months, Math.max(1, ((year ?? 1) - 1) * 12 + 1));
  return {
    ok: true,
    any: monthly.value + annual.value + oneTime.value > 0,
    value: {
      monthly: monthly.value, monthlyFromMonth: 1, annual: annual.value,
      oneTime: oneTime.value > 0 ? { month, amount: oneTime.value } : null,
      feePct: fee.value, strategy: form.strategy,
    },
  };
}
