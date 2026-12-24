import axios from 'axios';
import { isValidListingItem, isValidRssItem } from '../../domain/feedFields/validItem';
import { buildJsonFieldMap } from '../../domain/attributes/buildJsonFieldMap';
import { type DetectResult, TIMEOUT, buildBrowserHeaders } from './feedFetch';
import { detectIdPath, detectUrlPath } from '../../domain/listingPaths';

const get = (url: string, responseType: 'text' | 'json' = 'text') =>
  axios.get(url, {
    timeout: TIMEOUT,
    headers: buildBrowserHeaders(url),
    responseType,
    decompress: true,
    maxRedirects: 5,
    validateStatus: (s) => s < 400,
  });

/**
 * The probe-style fetch returns null on any failure (used during auto-detect
 * when each call may legitimately 404). The caller decides whether to keep
 * trying alternatives.
 */
const tryUrl = async (url: string, responseType: 'text' | 'json' = 'text') => {
  try {
    const r = await get(url, responseType);
    return r.data as unknown;
  } catch {
    return null;
  }
};

/** Try WordPress REST API — first via property CPT, then generic posts. */
export const probeWordPress = async (baseUrl: string): Promise<{ items: Record<string, unknown>[]; endpoint: string } | null> => {
  const origin = new URL(baseUrl).origin;

  // Try dedicated property CPTs first (WP Property, Easy Property Listings, etc.)
  const cptSlugs = ['property', 'listing', 'listings', 'real-estate', 'nekretnine', 'oglas'];
  for (const cpt of cptSlugs) {
    const data = await tryUrl(`${origin}/wp-json/wp/v2/${cpt}?per_page=5&_embed`, 'json');
    if (Array.isArray(data) && data.length > 0) {
      const validItems = (data as Record<string, unknown>[]).filter(item => isValidRssItem(item));
      if (validItems.length > 0) return { items: validItems, endpoint: `${origin}/wp-json/wp/v2/${cpt}` };
    }
  }

  // Generic posts endpoint — use stricter RSS validator to reject news/blog posts
  const data = await tryUrl(`${origin}/wp-json/wp/v2/posts?per_page=10&_embed`, 'json');
  if (Array.isArray(data) && data.length > 0) {
    const validItems = (data as Record<string, unknown>[]).filter(item => isValidRssItem(item));
    // Only accept if most posts look like listings (not a mixed news/listing site)
    if (validItems.length > 0 && validItems.length / data.length >= 0.4) {
      return { items: validItems, endpoint: `${origin}/wp-json/wp/v2/posts` };
    }
  }
  return null;
};

/** Try fetching the URL itself as a JSON array/object. */
export const probeJsonFeed = async (url: string): Promise<{ items: Record<string, unknown>[]; itemsPath: string } | null> => {
  const data = await tryUrl(url, 'json');
  if (!data || typeof data !== 'object') return null;
  if (Array.isArray(data) && data.length > 0) {
    const validItems = (data as Record<string, unknown>[]).filter(item => isValidListingItem(item));
    if (validItems.length > 0) return { items: validItems, itemsPath: '$[*]' };
  }
  // Common wrappers: { data: [], items: [], results: [], listings: [] }
  for (const key of ['data', 'items', 'results', 'listings', 'properties', 'nekretnine']) {
    const val = (data as Record<string, unknown>)[key];
    if (Array.isArray(val) && val.length > 0) {
      const validItems = (val as Record<string, unknown>[]).filter(item => isValidListingItem(item));
      if (validItems.length > 0) {
        return { items: validItems, itemsPath: `$.${key}[*]` };
      }
    }
  }
  return null;
};

/** Build a best-effort fieldMap from JSON-LD keys. */
export const jsonLdFieldMap = (): Record<string, string> => ({
  title: 'name',
  description: 'description',
  price: 'offers.price',
  imageUrl: 'image',
  address: 'address.streetAddress',
  city: 'address.addressLocality',
  country: 'address.addressCountry',
  lat: 'geo.latitude',
  lng: 'geo.longitude',
  beds: 'numberOfRooms',
  sqft: 'floorSize.value',
});

/** Build a best-effort fieldMap from a WordPress post. */
export const wpFieldMap = (): Record<string, string> => ({
  title: 'title.rendered',
  description: 'content.rendered',
  imageUrl: '_embedded.wp:featuredmedia[0].source_url',
  city: '_embedded.wp:term[0][0].name',
});

/**
 * Recursively walk a parsed JSON value looking for the deepest array of
 * objects that has at least one item — that's almost certainly the listings
 * array (e.g. `{ status: 'ok', meta: {...}, data: { listings: [ ... ] } }`).
 */
const findItemsArray = (
  obj: unknown,
  path = '$',
  depth = 0
): { items: Record<string, unknown>[]; path: string } | null => {
  if (obj == null || depth > 6) return null;
  if (Array.isArray(obj)) {
    if (obj.length > 0 && obj.every((v) => v && typeof v === 'object' && !Array.isArray(v))) {
      return { items: obj as Record<string, unknown>[], path };
    }
    return null;
  }
  if (typeof obj !== 'object') return null;
  // Prefer named keys that conventionally hold listings.
  const preferredKeys = ['listings', 'items', 'results', 'data', 'records', 'rows', 'properties', 'nekretnine', 'oglasi', 'anunturi', 'ofertas'];
  for (const k of preferredKeys) {
    if (k in (obj as Record<string, unknown>)) {
      const r = findItemsArray((obj as Record<string, unknown>)[k], `${path}.${k}`, depth + 1);
      if (r) return r;
    }
  }
  // Fall back to any nested array.
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const r = findItemsArray(v, `${path}.${k}`, depth + 1);
    if (r) return r;
  }
  return null;
};

/**
 * Analyze a pasted JSON string (single object or array) and build a fieldMap
 * from it. Tolerant of:
 *   - Top-level arrays:                 [{...}, {...}]
 *   - Wrapped arrays:                   { data: [{...}] }, { results: [{...}] }
 *   - Deeply nested arrays:             { response: { meta: {...}, data: { listings: [{...}] } } }
 *   - Single-listing objects:           { title: ..., price: ... }
 *   - Plain objects with metadata only: rejected with a friendly error.
 *
 * Does not make any network requests.
 */
/**
 * Recursively unwrap MongoDB Extended JSON ({ $oid, $date, $numberLong, ... })
 * so users can paste raw exports from Compass / mongoexport / Atlas without
 * manual cleanup. Plain values pass through untouched.
 */
const unwrapMongoExtendedJson = (input: unknown): unknown => {
  if (Array.isArray(input)) return input.map(unwrapMongoExtendedJson);
  if (input && typeof input === 'object') {
    const obj = input as Record<string, unknown>;
    const keys = Object.keys(obj);
    if (keys.length === 1) {
      const k = keys[0];
      const v = obj[k];
      if (k === '$oid' && typeof v === 'string') return v;
      if (k === '$date') {
        if (typeof v === 'string' || typeof v === 'number') return v;
        if (v && typeof v === 'object' && '$numberLong' in (v as object)) {
          const n = Number((v as { $numberLong: string }).$numberLong);
          return Number.isFinite(n) ? new Date(n).toISOString() : v;
        }
      }
      if (k === '$numberLong' || k === '$numberInt' || k === '$numberDouble' || k === '$numberDecimal') {
        const n = Number(v);
        return Number.isFinite(n) ? n : v;
      }
    }
    const out: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
      out[key] = unwrapMongoExtendedJson(value);
    }
    return out;
  }
  return input;
};

/**
 * Pasted JSON often carries characters JSON doesn't allow: non-breaking
 * spaces as indentation, zero-width spaces, "smart" quotes, Unicode line
 * separators, trailing commas. (Same cleanup as the wizard's.)
 */
const sanitizePastedJson = (raw: string): string => {
  return raw
    .replace(/^\uFEFF/, '')
    .replace(/[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g, ' ')
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, '')
    .replace(/[\u2028\u2029]/g, '\n')
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/[\u2018\u2019\u201A\u201B\u2032]/g, "'")
    .replace(/,(\s*[}\]])/g, '$1')
    .trim();
};

export const detectFromJsonSample = (jsonString: string): DetectResult => {
  const trimmed = sanitizePastedJson(jsonString);
  if (!trimmed) {
    throw new Error('Please paste a JSON sample to analyze.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (err) {
    const msg = (err as Error).message.split('\n')[0];
    throw new Error(`Invalid JSON — ${msg}. Make sure to paste a complete JSON object or array.`);
  }
  parsed = unwrapMongoExtendedJson(parsed);

  let items: Record<string, unknown>[] = [];
  let itemsPath = '$[*]';

  if (Array.isArray(parsed)) {
    items = (parsed as unknown[]).filter((v): v is Record<string, unknown> => v !== null && typeof v === 'object' && !Array.isArray(v));
  } else if (parsed && typeof parsed === 'object') {
    // First try a recursive search for the deepest object-array.
    const found = findItemsArray(parsed);
    if (found) {
      items = found.items;
      itemsPath = found.path === '$' ? '$[*]' : `${found.path}[*]`;
    } else {
      // No array found — treat the whole object as a single listing.
      items = [parsed as Record<string, unknown>];
      itemsPath = '$';
    }
  } else {
    throw new Error('JSON must be an object or array of listings, not a primitive value.');
  }

  if (items.length === 0) {
    throw new Error(
      'The JSON parsed correctly, but no listing-shaped objects were found. ' +
      'Make sure your sample is either an array of listings, or an object containing one (e.g. { "data": [ ... ] }).'
    );
  }

  const validItems = items.filter((item) => isValidListingItem(item));
  if (validItems.length === 0) {
    // Provide a helpful summary of what keys are present so the user can adjust.
    const sampleKeys = Object.keys(items[0]).slice(0, 10).join(', ');
    throw new Error(
      `Found ${items.length} object(s), but none look like real-estate listings. ` +
      `A listing should have at least one of: title/name, price, address/city, or property details ` +
      `(beds, area, etc). Keys in your sample: ${sampleKeys || '(none)'}.`
    );
  }

  const sample = validItems[0];
  return {
    adapterType: 'jsonFeed',
    adapterConfig: {
      itemsPath,
      idPath: detectIdPath(sample),
      urlPath: detectUrlPath(sample),
    },
    fieldMap: buildJsonFieldMap(sample),
    sample,
    hint: `JSON sample analyzed — ${validItems.length} valid listing(s) detected out of ${items.length}`,
  };
};
