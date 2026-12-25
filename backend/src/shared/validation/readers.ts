import { resolveId } from '../../utils/idObfuscation';
import { bad, good, type Reader } from './parsed';

export interface TextRule { min?: number; max: number; pattern?: RegExp; trim?: boolean }

/** A text of any script. An object or an array is refused, so no operator can arrive where a text belongs. */
export const text = ({ min = 1, max, pattern, trim = true }: TextRule): Reader<string> => (raw) => {
  if (typeof raw !== 'string') return bad('must be text');
  const value = trim ? raw.trim() : raw;
  if (value.length < min) return bad(min === 1 ? 'is required' : `must have at least ${min} characters`);
  if (value.length > max) return bad(`must have at most ${max} characters`);
  if (pattern && !pattern.test(value)) return bad('has an invalid format');
  return good(value);
};

export const oneOf = <const T extends string>(allowed: readonly T[]): Reader<T> => (raw) =>
  typeof raw === 'string' && (allowed as readonly string[]).includes(raw) ? good(raw as T) : bad(`must be one of: ${allowed.join(', ')}`);

/** A database id, raw or in the obfuscated form the API hands out; always answers with the raw form. */
export const objectId = (): Reader<string> => (raw) => {
  const id = typeof raw === 'string' ? resolveId(raw) : null;
  return id && /^[a-fA-F0-9]{24}$/.test(id) ? good(id.toLowerCase()) : bad('is not a valid id');
};

export const flag = (): Reader<boolean> => (raw) => {
  if (raw === true || raw === 'true') return good(true);
  if (raw === false || raw === 'false') return good(false);
  return bad('must be true or false');
};

export const list = <T>(item: Reader<T>, { max }: { max: number }): Reader<T[]> => (raw) => {
  if (!Array.isArray(raw)) return bad('must be a list');
  if (raw.length > max) return bad(`can have at most ${max} entries`);
  const values: T[] = [];
  for (const entry of raw) {
    const parsed = item(entry);
    if (parsed.ok === false) return parsed;
    values.push(parsed.value);
  }
  return good(values);
};

export const optional = <T>(reader: Reader<T>): Reader<T | undefined> => (raw) =>
  raw === undefined || raw === null || raw === '' ? good(undefined) : reader(raw);

const PRACTICAL_EMAIL = /^[^\s@<>"'(),;:\\[\]]+@[^\s@<>"'(),;:\\[\]]+\.[^\s@<>"'(),;:\\[\]]{2,}$/;
/** An email address, in lower case as accounts are stored. */
export const email = (): Reader<string> => (raw) => {
  const parsed = text({ max: 254, pattern: PRACTICAL_EMAIL })(raw);
  return parsed.ok ? good(parsed.value.toLowerCase()) : bad('is not a valid email address');
};

/** A day or a moment, from an ISO text; years far outside a human plan are refused. */
export const date = ({ min, max }: { min?: Date; max?: Date } = {}): Reader<Date> => (raw) => {
  const value = raw instanceof Date ? raw : typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw) && raw.length <= 40 ? new Date(raw) : null;
  if (!value || Number.isNaN(value.getTime())) return bad('must be a date');
  const year = value.getUTCFullYear();
  if (year < 1900 || year > 2200) return bad('is outside the possible years');
  if (min && value < min) return bad('is too early');
  if (max && value > max) return bad('is too late');
  return good(value);
};
