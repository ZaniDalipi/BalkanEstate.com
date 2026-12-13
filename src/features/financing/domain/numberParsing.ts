/**
 * Locale-tolerant parsing of what a person types or pastes:
 * "3,2", "3.25", "132.000", "132,000", "132 000,50 €", "€132,000.00".
 *
 * - Both "." and "," present → the last one is the decimal separator.
 * - One kind of separator repeated → thousands grouping.
 * - One single separator → for a rate it is the decimal point; for an amount
 *   it is a thousands separator only when exactly three digits follow it.
 */
export type NumberKind = 'amount' | 'rate' | 'integer';

const STRIP = /[\s\u00A0\u202F'\u2019\u20AC]|eur/gi;

export function parseLocaleNumber(raw: string, kind: NumberKind = 'amount'): number | null {
  const text = raw.replace(STRIP, '');
  if (text === '' || !/^-?[\d.,]+$/.test(text)) return null;
  const negative = text.startsWith('-');
  const body = negative ? text.slice(1) : text;
  const normalized = normalizeSeparators(body, kind);
  if (normalized === null || !/^\d*\.?\d*$/.test(normalized) || /^\.?$/.test(normalized)) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value)) return null;
  return negative ? -value : value;
}

function normalizeSeparators(body: string, kind: NumberKind): string | null {
  const lastDot = body.lastIndexOf('.');
  const lastComma = body.lastIndexOf(',');
  if (lastDot >= 0 && lastComma >= 0) {
    const decimal = lastDot > lastComma ? '.' : ',';
    const group = decimal === '.' ? ',' : '.';
    const [intPart, frac, ...rest] = body.split(decimal);
    if (rest.length > 0 || frac.includes(group)) return null;
    return `${intPart.split(group).join('')}.${frac}`;
  }
  const sep = lastDot >= 0 ? '.' : lastComma >= 0 ? ',' : null;
  if (sep === null) return body;
  const parts = body.split(sep);
  if (parts.length > 2) return groupsAreValid(parts) ? parts.join('') : null;
  const [intPart, frac] = parts;
  const looksGrouped = frac.length === 3 && intPart.length > 0 && intPart.length <= 3 && intPart !== '0';
  if ((kind === 'amount' || kind === 'integer') && looksGrouped) return intPart + frac;
  return `${intPart}.${frac}`;
}

function groupsAreValid(parts: string[]): boolean {
  return parts[0].length >= 1 && parts[0].length <= 3 && parts.slice(1).every((p) => p.length === 3);
}
