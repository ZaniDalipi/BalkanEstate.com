import { parseLocaleNumber } from './numberParsing';
import type { SimpleLoanInput } from './mortgage';

export const LIMITS = {
  maxPrice: 1_000_000_000,
  minYears: 1,
  maxYears: 40,
  maxRatePct: 30,
} as const;

/** Error codes; the presentation layer turns each into a translated sentence. */
export type FieldError =
  | 'required'
  | 'notANumber'
  | 'negative'
  | 'priceZero'
  | 'priceTooHigh'
  | 'downAbovePrice'
  | 'percentAbove100'
  | 'yearsRange'
  | 'yearsWhole'
  | 'rateRange';

export type DownPaymentBasis = 'percent' | 'amount';

/** What the form holds: exactly what the person typed. */
export interface SimpleFormValues {
  price: string;
  down: string;
  downBasis: DownPaymentBasis;
  years: string;
  rate: string;
}

export type FormErrors = Partial<Record<'price' | 'down' | 'years' | 'rate', FieldError>>;

export type ValidationResult =
  | { ok: true; value: SimpleLoanInput }
  | { ok: false; errors: FormErrors };

type Parsed = { ok: true; value: number } | { ok: false; error: FieldError };

function parseField(raw: string, kind: 'amount' | 'rate' | 'integer'): Parsed {
  if (raw.trim() === '') return { ok: false, error: 'required' };
  const value = parseLocaleNumber(raw, kind);
  if (value === null) return { ok: false, error: 'notANumber' };
  if (value < 0) return { ok: false, error: 'negative' };
  return { ok: true, value };
}

export function validatePrice(raw: string): Parsed {
  const p = parseField(raw, 'amount');
  if (p.ok === false) return p;
  if (p.value <= 0) return { ok: false, error: 'priceZero' };
  if (p.value > LIMITS.maxPrice) return { ok: false, error: 'priceTooHigh' };
  return p;
}

export function validateYears(raw: string): Parsed {
  const p = parseField(raw, 'integer');
  if (p.ok === false) return p;
  if (!Number.isInteger(p.value)) return { ok: false, error: 'yearsWhole' };
  if (p.value < LIMITS.minYears || p.value > LIMITS.maxYears) return { ok: false, error: 'yearsRange' };
  return p;
}

export function validateRate(raw: string): Parsed {
  const p = parseField(raw, 'rate');
  if (p.ok === false) return p;
  if (p.value > LIMITS.maxRatePct) return { ok: false, error: 'rateRange' };
  return p;
}

/** Down payment in EUR, from either a percentage or an amount. */
export function validateDown(raw: string, basis: DownPaymentBasis, price: number | null): Parsed {
  const p = parseField(raw, 'amount');
  if (p.ok === false) return p;
  if (basis === 'percent') {
    if (p.value > 100) return { ok: false, error: 'percentAbove100' };
    return { ok: true, value: price === null ? 0 : (price * p.value) / 100 };
  }
  if (price !== null && p.value > price) return { ok: false, error: 'downAbovePrice' };
  return p;
}

export function validateSimpleForm(values: SimpleFormValues): ValidationResult {
  const price = validatePrice(values.price);
  const down = validateDown(values.down, values.downBasis, price.ok ? price.value : null);
  const years = validateYears(values.years);
  const rate = validateRate(values.rate);
  if (price.ok && down.ok && years.ok && rate.ok) {
    return {
      ok: true,
      value: { propertyPrice: price.value, downPayment: down.value, annualRatePct: rate.value, months: years.value * 12 },
    };
  }
  const errors: FormErrors = {};
  if (price.ok === false) errors.price = price.error;
  if (down.ok === false) errors.down = down.error;
  if (years.ok === false) errors.years = years.error;
  if (rate.ok === false) errors.rate = rate.error;
  return { ok: false, errors };
}
