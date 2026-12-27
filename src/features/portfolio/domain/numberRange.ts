/** The two ends of a price or size range, as typed. Pure. */

export interface NumberRange {
  min: number | null;
  max: number | null;
}

const readEnd = (digits: string): number | null => Number(digits) || null;

export const isBackwards = ({ min, max }: NumberRange): boolean => min !== null && max !== null && min > max;

export function readRange(min: string, max: string): { ok: true; value: NumberRange } | { ok: false } {
  const value = { min: readEnd(min), max: readEnd(max) };
  return isBackwards(value) ? { ok: false } : { ok: true, value };
}
