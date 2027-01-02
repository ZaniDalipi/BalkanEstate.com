import { AppError } from '../http/coded';
import type { Reader } from './parsed';

type Shape = Record<string, Reader<unknown>>;
export type FieldsOf<S extends Shape> = { [K in keyof S]: S[K] extends Reader<infer T> ? T : never };

export type FieldsResult<S extends Shape> =
  | { ok: true; value: FieldsOf<S> }
  | { ok: false; field: string; reason: string };

export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Reads exactly the fields a request may carry. Whatever else the client sent
 * (`role`, `isSubscribed`, `ownerId`…) is not in the result, so it cannot reach
 * a query or a document.
 */
export const parseFields = <S extends Shape>(source: unknown, shape: S): FieldsResult<S> => {
  const input = isPlainObject(source) ? source : {};
  const value: Record<string, unknown> = {};
  for (const [field, read] of Object.entries(shape)) {
    const parsed = read(Object.prototype.hasOwnProperty.call(input, field) ? input[field] : undefined);
    if (parsed.ok === false) return { ok: false, field, reason: parsed.reason };
    if (parsed.value !== undefined) value[field] = parsed.value;
  }
  return { ok: true, value: value as FieldsOf<S> };
};

/** The same, for services and `handle()` controllers: a refused field is a 400 that names it. */
export const readFields = <S extends Shape>(source: unknown, shape: S): FieldsOf<S> => {
  const result = parseFields(source, shape);
  if (result.ok === false) throw AppError.badRequest('INVALID_FIELD', `${result.field} ${result.reason}`, result.field);
  return result.value;
};
