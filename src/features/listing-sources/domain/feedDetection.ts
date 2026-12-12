/**
 * Adding a feed: what the wizard sends to detect a feed and the feed it saves.
 * Pure rules, moved out of AddFeedWizard (P3-B7a) unchanged.
 */
import { cleanPastedJson } from './pastedJson';
import type { DetectMethod, DetectResult, ListingSourceInput } from './listingSource';

/** How the detected adapter is named in the "detected" banner. */
export const ADAPTER_LABELS: Record<string, string> = {
  rss: 'RSS / Atom feed',
  jsonFeed: 'JSON feed',
  xmlFeed: 'XML feed',
  jsonLd: 'Schema.org JSON-LD',
  customApi: 'Custom API',
  htmlScrape: 'HTML listings page',
};

/**
 * Normalize MongoDB Extended JSON ({ "$oid": "..." }, { "$date": ... }, etc.)
 * into plain JSON values. Lets users paste raw exports from Compass/Atlas/mongoexport
 * without manually stripping the wrappers.
 */
export const normalizeMongoExtendedJson = (input: unknown): unknown => {
  if (Array.isArray(input)) return input.map(normalizeMongoExtendedJson);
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
    for (const [k, v] of Object.entries(obj)) {
      out[k] = normalizeMongoExtendedJson(v);
    }
    return out;
  }
  return input;
};

export type FeedAuthType = 'none' | 'bearer' | 'apiKey' | 'basic';
export interface HeaderRow { key: string; value: string }

/** What the owner entered to sign in to a custom API. */
export interface FeedAuth {
  type: FeedAuthType;
  bearerToken: string;
  apiKeyHeader: string;
  apiKeyValue: string;
  basicUser: string;
  basicPass: string;
  extraHeaders: HeaderRow[];
}

/** The request headers a custom API is called with (blank values left out). */
export const buildAuthHeaders = (auth: FeedAuth): Record<string, string> => {
  const h: Record<string, string> = {};
  if (auth.type === 'bearer' && auth.bearerToken.trim()) h['Authorization'] = `Bearer ${auth.bearerToken.trim()}`;
  if (auth.type === 'apiKey' && auth.apiKeyHeader.trim() && auth.apiKeyValue.trim()) {
    h[auth.apiKeyHeader.trim()] = auth.apiKeyValue.trim();
  }
  if (auth.type === 'basic' && auth.basicUser.trim()) {
    h['Authorization'] = `Basic ${btoa(`${auth.basicUser.trim()}:${auth.basicPass.trim()}`)}`;
  }
  for (const row of auth.extraHeaders) {
    if (row.key.trim() && row.value.trim()) h[row.key.trim()] = row.value.trim();
  }
  return h;
};

/** The feed's default name: the URL's host without "www.", or null for a URL that doesn't parse. */
export const nameFromUrl = (rawUrl: string): string | null => {
  try { return new URL(rawUrl).hostname.replace('www.', ''); } catch { return null; }
};

/** The sample listing's value at `path` (`a.b`, `images[0]`), as text; '' when missing. */
export const sampleValue = (sample: Record<string, unknown>, path: string): string => {
  let cur: unknown = sample;
  for (const p of path.split('.')) {
    if (cur == null || typeof cur !== 'object') return '';
    const idx = p.match(/\[(\d+)\]/)?.[1];
    const node = cur as Record<string, unknown> & unknown[];
    cur = idx !== undefined ? node[parseInt(idx, 10)] : node[p];
  }
  return cur != null ? String(cur) : '';
};

/** Title, price, city and image of the sample listing, read through the field map. */
export const sampleSummary = (sample: Record<string, unknown>, fieldMap: Record<string, string>) => {
  const get = (path: string) => sampleValue(sample, path);
  return {
    title: get(fieldMap.title ?? 'title') || get('title') || get('name'),
    price: get(fieldMap.price ?? 'price') || get('price'),
    city: get(fieldMap.city ?? 'city') || get('city'),
    image: get(fieldMap.imageUrl ?? 'image') || get('enclosure.url'),
  };
};

/** What the wizard holds when the owner saves. */
export interface FeedDraft {
  method: DetectMethod;
  url: string;
  apiUrl: string;
  sampleJson: string;
  name: string;
  detected: DetectResult;
  fieldMap: Record<string, string>;
}

/**
 * The feed to create. A pasted sample with no API URL is stored inline (cleaned,
 * so the import parses exactly what was analysed); with an API URL, that URL
 * is the endpoint.
 */
export const feedToSave = (draft: FeedDraft): ListingSourceInput => {
  const { method, detected } = draft;
  const trimmedApiUrl = draft.apiUrl.trim();
  const baseUrl =
    method === 'customApi' ? trimmedApiUrl :
    method === 'sampleJson' ? (trimmedApiUrl || (detected.adapterConfig.url as string | undefined) || 'manual://imported') :
    draft.url.trim();

  const adapterConfig: Record<string, unknown> = { ...detected.adapterConfig };
  if (method === 'sampleJson') {
    if (trimmedApiUrl) {
      adapterConfig.endpoint = trimmedApiUrl;
      delete adapterConfig.inlineJson;
    } else {
      adapterConfig.inlineJson = cleanPastedJson(draft.sampleJson);
      delete adapterConfig.endpoint;
    }
  }

  const sourceName = draft.name.trim() || (baseUrl && !baseUrl.startsWith('manual://')
    ? (() => { try { return new URL(baseUrl).hostname; } catch { return 'My feed'; } })()
    : 'Pasted JSON');

  return {
    name: sourceName,
    baseUrl,
    adapterType: detected.adapterType,
    adapterConfig,
    fieldMap: draft.fieldMap,
    enabled: true,
  };
};
