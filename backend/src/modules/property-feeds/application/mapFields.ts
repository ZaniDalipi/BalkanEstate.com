import { JSONPath } from 'jsonpath-plus';
import type { IListingSource } from '../infrastructure/models/ListingSource';
import type { RawListing } from '../infrastructure/adapters/types';
import { fillFromRecordAttributes } from '../domain/attributes/recordAttributes';
import { selectListingPhotos } from '../domain/attributes/listingPhotos';
import { splitJoinedUrls } from '../domain/attributes/joinedValues';
import { enrichFromDetailHtml } from './listingHtmlEnricher';

const queryPath = (data: unknown, path: string): unknown => {
  if (!path) return undefined;
  // Bare string ⇒ literal key on the raw object.
  if (!path.startsWith('$') && !path.includes('.')) {
    return (data as Record<string, unknown>)?.[path];
  }
  try {
    return JSONPath({ path, json: data as object, wrap: false }) as unknown;
  } catch {
    // A path this record can't answer (e.g. a saved path with "@" in it) is no value, not a failed import.
    return undefined;
  }
};

/**
 * Apply `source.fieldMap` to extract canonical fields from the raw payload.
 * Keys of fieldMap are IProperty paths; values are JSONPath expressions
 * (or bare keys) into `raw.raw`.
 */
/**
 * XML lists arrive wrapped in their element: `<images><image>a</image>
 * <image>b</image></images>` parses to `{ image: ['a', 'b'] }` (or to
 * `{ image: 'a' }` with one item). Unwrap them to the list.
 */
const LIST_FIELDS = new Set(['images', 'amenities']);

const unwrapXmlList = (propKey: string, v: unknown): unknown => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const values = Object.values(v as Record<string, unknown>);
  if (values.length !== 1) return v;
  const [inner] = values;
  if (Array.isArray(inner)) return inner;
  return LIST_FIELDS.has(propKey) && (typeof inner === 'string' || (inner && typeof inner === 'object')) ? [inner] : v;
};

/**
 * A value of a single-valued field that is an object: an XML text node
 * (`{ _: '185000', currency: 'EUR' }`) or a wrapper (`{ value: 74 }`) gives
 * its text; a structure (`address: { streetAddress, addressLocality }`)
 * gives nothing, so its parts are read one by one instead.
 */
const scalarOfObject = (v: Record<string, unknown>): unknown => {
  for (const k of ['_', '#text', 'value', 'text', 'name', '@value']) {
    const inner = v[k];
    if (typeof inner === 'string' || typeof inner === 'number') return inner;
  }
  return undefined;
};

const applyFieldMap = (raw: RawListing, source: IListingSource): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const [propKey, rawPath] of Object.entries(source.fieldMap ?? {})) {
    let v = unwrapXmlList(propKey, queryPath(raw.raw, rawPath));
    if (v && typeof v === 'object' && !Array.isArray(v) && !LIST_FIELDS.has(propKey) && propKey !== 'imageUrl') {
      v = scalarOfObject(v as Record<string, unknown>);
    }
    if (v !== undefined && v !== null && v !== '') out[propKey] = v;
  }
  return out;
};

/**
 * Every canonical field we can read from one raw listing, before parsing:
 * the source's field map first, then the detail page (JSON-LD, OpenGraph,
 * label/value blocks), then an attribute-by-attribute pass over the raw
 * record. Pure — no network, no database — so the preview can share it.
 */
export const extractMappedFields = (raw: RawListing, source: IListingSource): Record<string, unknown> => {
  const mapped = applyFieldMap(raw, source);

  // Adapters that fetch a per-listing HTML detail page (e.g. HtmlScrapeAdapter
  // with followDetails=true) attach the raw HTML at raw.raw.detailHtml. Pull
  // every structured-data signal we can find from it (JSON-LD, OpenGraph,
  // microdata, image galleries) without overwriting fields the index card
  // already supplied — those are typically more accurate.
  const detailHtml = (raw.raw as Record<string, unknown> | undefined)?.detailHtml;
  if (typeof detailHtml === 'string' && detailHtml.length > 0) {
    enrichFromDetailHtml(detailHtml, raw.url ?? source.baseUrl ?? '', mapped);
  }

  // Attribute-by-attribute pass over the whole raw record: any key the field
  // map didn't cover (bathrooms, living rooms, floor, heating…) is recognised
  // by name in every supported language and filled in when still empty.
  fillFromRecordAttributes(raw.raw, mapped);

  // Don't carry the raw HTML blob into sourceMetadata — it's huge and adds nothing.
  if ('detailHtml' in mapped) delete mapped.detailHtml;
  return mapped;
};

/** Photo URLs in a value: a URL, an { url | src | href } object, or a list of either. */
const photoUrlsIn = (value: unknown): string[] => {
  if (typeof value === 'string') return splitJoinedUrls(value);
  if (Array.isArray(value)) return value.flatMap(photoUrlsIn);
  if (value && typeof value === 'object') {
    const o = value as { url?: unknown; src?: unknown; href?: unknown; _?: unknown };
    const u = [o.url, o.src, o.href, o._].find((x): x is string => typeof x === 'string');
    return u ? [u] : [];
  }
  return [];
};

export const collectImageUrls = (mapped: Record<string, unknown>): string[] => {
  const urls = [...photoUrlsIn(mapped.imageUrl), ...photoUrlsIn(mapped.images)];
  // Real photos only, each once in its largest size, no more than a listing may have.
  return selectListingPhotos(urls.filter(Boolean));
};
