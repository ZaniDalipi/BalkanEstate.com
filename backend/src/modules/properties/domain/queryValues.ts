/**
 * Query values as the search may use them. Pure. Each returns undefined for a
 * value that cannot be used, which then counts as not asked for.
 */

const MAX_TEXT = 200;
/** A feature comes with its translations, separated by `|`. */
const MAX_ALTERNATIVES = 700;

/** Repeated parameters: the last one counts, as everywhere else in the API. */
const single = (raw: unknown): unknown => (Array.isArray(raw) ? raw[raw.length - 1] : raw);

const upTo = (raw: unknown, most: number): string | undefined =>
  typeof raw === 'string' && raw !== '' ? raw.slice(0, most) : undefined;

export const text = (raw: unknown): string | undefined => upTo(single(raw), MAX_TEXT);

/** A number moved into `[least, most]`, still written as text. */
export const numberWithin = (least: number, most: number) => (raw: unknown): string | undefined => {
  const value = text(raw)?.trim();
  const number = value ? Number(value) : NaN;
  return Number.isFinite(number) ? String(Math.min(most, Math.max(least, number))) : undefined;
};

export const oneOf = (values: readonly string[]) => (raw: unknown): string | undefined => {
  const value = text(raw);
  return value !== undefined && values.includes(value) ? value : undefined;
};

/** A parameter that may be repeated. */
export const texts = (raw: unknown): string[] | undefined => {
  const values = (Array.isArray(raw) ? raw : [raw]).flatMap((value) => upTo(value, MAX_ALTERNATIVES) ?? []);
  return values.length > 0 ? values : undefined;
};
