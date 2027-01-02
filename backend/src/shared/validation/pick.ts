import { isPlainObject } from './fields';

/** For documents whose model checks the values itself: only the named fields get as far as the model. */
export const pickFields = <K extends string>(source: unknown, fields: readonly K[]): Partial<Record<K, unknown>> => {
  if (!isPlainObject(source)) return {};
  const picked: Partial<Record<K, unknown>> = {};
  for (const field of fields) {
    if (Object.prototype.hasOwnProperty.call(source, field) && source[field] !== undefined) picked[field] = source[field];
  }
  return picked;
};
