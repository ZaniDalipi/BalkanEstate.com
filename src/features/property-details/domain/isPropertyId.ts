import { OBJECT_ID_PATTERN, PUBLIC_ID_PATTERN } from '@/backend/src/contracts/ids';

/**
 * True for an id the property API accepts: the encoded 16-character id every
 * API response carries (`id`), or a raw 24-character ObjectId (the formats are
 * the API contract's). Anything else would only earn a 400, so queries skip it.
 */
export const isPropertyId = (value: string): boolean =>
  OBJECT_ID_PATTERN.test(value) || PUBLIC_ID_PATTERN.test(value);
