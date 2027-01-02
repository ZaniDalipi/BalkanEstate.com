import { bad, good, type Parsed, type Reader } from './parsed';

export interface NumberRule {
  min?: number;
  max?: number;
  integer?: boolean;
  /** Digits allowed after the point; money has 2. */
  maxDecimals?: number;
}

/** "12", "-3.5" — not "", "0x1f", "1e9", " ", "Infinity" or "12abc". */
const DECIMAL = /^[+-]?\d{1,15}(?:\.\d{1,10})?$/;

const decimalsOf = (value: number): number => {
  const text = String(value);
  if (text.includes('e-')) return Number(text.split('e-')[1]);
  return text.split('.')[1]?.length ?? 0;
};

/** A finite number within bounds, from a number or a plain decimal text (query strings, CSV, forms). */
export const parseNumber = (raw: unknown, rule: NumberRule = {}): Parsed<number> => {
  let value: number;
  if (typeof raw === 'number') value = raw;
  else if (typeof raw === 'string' && DECIMAL.test(raw.trim())) value = Number(raw.trim());
  else return bad('must be a number');

  if (!Number.isFinite(value)) return bad('must be a number');
  if (rule.integer && !Number.isSafeInteger(value)) return bad('must be a whole number');
  if (rule.min !== undefined && value < rule.min) return bad(`must be at least ${rule.min}`);
  if (rule.max !== undefined && value > rule.max) return bad(`must be at most ${rule.max}`);
  if (rule.maxDecimals !== undefined && decimalsOf(value) > rule.maxDecimals) return bad(`can have at most ${rule.maxDecimals} decimals`);
  return good(value === 0 ? 0 : value); // no -0
};

export const number = (rule: NumberRule = {}): Reader<number> => (raw) => parseNumber(raw, rule);
export const integer = (rule: Omit<NumberRule, 'integer'> = {}): Reader<number> => (raw) => parseNumber(raw, { ...rule, integer: true });
