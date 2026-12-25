/**
 * The room/area tags a listing photo may carry.
 *
 * The list is the API contract's (`contracts/property.ts`), shared with the web
 * app. The Mongoose enum on `Property.images[].tag` and the AI image-tagging
 * schema (modules/ai) read it from here.
 */
import { PROPERTY_IMAGE_TAGS, type PropertyImageTag } from '../../contracts/property';

export { PROPERTY_IMAGE_TAGS };
export type { PropertyImageTag };

/** True for one of the known photo tags (anything else from the database is not passed on to visitors). */
export const isPropertyImageTag = (value: unknown): value is PropertyImageTag =>
  typeof value === 'string' && (PROPERTY_IMAGE_TAGS as readonly string[]).includes(value);
