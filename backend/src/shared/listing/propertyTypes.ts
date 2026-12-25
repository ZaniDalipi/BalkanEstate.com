/**
 * The property types a listing may be filed under.
 *
 * The list is the API contract's (`contracts/property.ts`), shared with the web
 * app. The Mongoose enum on `Property.propertyType`, and every controller that
 * validates a client-supplied type, read it from here.
 */
import { PROPERTY_TYPES, type PropertyType } from '../../contracts/property';

export { PROPERTY_TYPES };
export type { PropertyType };

export const isPropertyType = (value: unknown): value is PropertyType =>
  typeof value === 'string' && (PROPERTY_TYPES as readonly string[]).includes(value);

/** Human-readable list for the message a rejected request gets back. */
export const PROPERTY_TYPES_LABEL = PROPERTY_TYPES.join(', ');
