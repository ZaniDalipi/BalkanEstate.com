import { Property } from '../../properties/models';
import { getAdapter } from '../infrastructure/adapters';
import { knownListingIds } from './knownListingIds';
import { throwIfCancelled } from '../../../infrastructure/jobs/jobCancellation';
import type { IListingSource } from '../infrastructure/models/ListingSource';
import type { FetchOptions, PageCache, RawListing } from '../infrastructure/adapters/types';
import { extractMappedFields } from '../domain/feedFields/mapFields';
import { parsePriceAmount } from '../domain/feedFields/price';
import { resolveLocation } from '../domain/attributes/resolveLocation';

export interface PreviewListing {
  rawId: string;
  title?: string;
  price?: number;
  city?: string;
  country?: string;
  propertyType?: string;
  beds?: number;
  baths?: number;
  sqft?: number;
  imageUrl?: string;
  sourceUrl?: string;
  isNew: boolean;
}

interface PreviewSession {
  sourceId: string;
  items: PreviewListing[];
  rawMap: Record<string, RawListing>;
  createdAt: number;
}

const SESSION_TTL_MS = 30 * 60 * 1000;
const sessions = new Map<string, PreviewSession>();

setInterval(() => {
  const now = Date.now();
  for (const [id, s] of sessions) {
    if (now - s.createdAt > SESSION_TTL_MS) sessions.delete(id);
  }
}, 5 * 60 * 1000).unref();

const createSession = (sourceId: string, items: PreviewListing[], raws: RawListing[]): string => {
  const rawMap: Record<string, RawListing> = {};
  for (const r of raws) rawMap[r.id] = r;
  const previewId = `prev-${sourceId.slice(-6)}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  sessions.set(previewId, { sourceId, items, rawMap, createdAt: Date.now() });
  return previewId;
};

export const getPreviewSession = (previewId: string): PreviewSession | undefined => {
  const s = sessions.get(previewId);
  if (!s) return undefined;
  if (Date.now() - s.createdAt > SESSION_TTL_MS) {
    sessions.delete(previewId);
    return undefined;
  }
  return s;
};

export const deletePreviewSession = (previewId: string): void => {
  sessions.delete(previewId);
};

const str = (v: unknown): string | undefined => {
  if (v == null) return undefined;
  const s = String(v).trim();
  return s || undefined;
};

const num = (v: unknown): number | undefined => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

// Match both attribute-order variants of <meta property="og:image">
const OG_IMAGE_RE =
  /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']|<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i;

const PRICE_HTML_RE =
  /(?:€|\bEUR\b|\bUSD\b|\$|\bGBP\b|£|\bRSD\b|\bHRK\b|\bkn\b|\bMKD\b|\bBAM\b|\bRON\b|\bBGN\b|\bALL\b|\bHUF\b)\s*[\d.,]{2,}|[\d.,]{2,}\s*(?:€|\bEUR\b|\bUSD\b|\$|\bGBP\b|£|\bRSD\b|\bHRK\b|\bkn\b|\bMKD\b|\bBAM\b|\bRON\b|\bBGN\b|\bALL\b|\bHUF\b)/i;

const AREA_HTML_RE = /\b\d+(?:[.,]\d+)?\s*(?:m²|m2|sqm|sq\s*ft|square\s*meters)\b/i;

const LISTING_JSONLD_RE =
  /"@type"\s*:\s*"(?:RealEstateListing|Residence|Apartment|House|SingleFamilyResidence|Product|Place)"/i;

/**
 * Heuristic: does this fetched detail page actually look like a real estate
 * listing? We require at least one of:
 * - Structured JSON-LD schema (most authoritative)
 * - Visible price or area in the HTML (common patterns)
 * - A title extracted from the index card (trusts the adapter's URL filtering)
 *
 * This is permissive by design. We'd rather let a non-listing through the
 * preview (user can reject it) than drop a real listing because its detail
 * page doesn't display price/area prominently.
 */
const isLikelyListingHtml = (html: string, hasTitle: boolean): boolean => {
  if (!html) return true; // No detail HTML to check — trust the adapter.
  if (LISTING_JSONLD_RE.test(html)) return true; // JSON-LD is authoritative.
  if (PRICE_HTML_RE.test(html)) return true; // Price visible.
  if (AREA_HTML_RE.test(html)) return true; // Area visible.
  // If we have a title from the index card, trust the adapter's URL filter.
  if (hasTitle) return true;
  // No signals at all — probably not a listing.
  return false;
};

const firstImage = (mapped: Record<string, unknown>): string | undefined => {
  const imgs = mapped.images;
  if (Array.isArray(imgs) && imgs.length) {
    const first = imgs[0];
    return str(typeof first === 'object' && first ? (first as Record<string, unknown>).url : first);
  }
  return str(mapped.imageUrl ?? mapped.image);
};

/**
 * Preview card for one raw listing, built with the same field mapping the
 * real import uses (field map → detail page → attribute-by-attribute pass),
 * so what the user approves is what gets imported.
 */
const extractPreviewItem = (raw: RawListing, source: IListingSource): Omit<PreviewListing, 'isNew'> => {
  const r = raw.raw;
  const mapped = extractMappedFields(raw, source);
  const location = resolveLocation(mapped, raw.url);

  let imageUrl = firstImage(mapped);
  // For HTML-scraped items the raw fields may be absent; fall back to the
  // OpenGraph image tag embedded in the fetched detail page HTML.
  if (!imageUrl && typeof r.detailHtml === 'string') {
    const m = (r.detailHtml as string).match(OG_IMAGE_RE);
    if (m) imageUrl = str(m[1] ?? m[2]);
  }

  return {
    rawId: raw.id,
    title: str(mapped.title),
    price: parsePriceAmount(mapped.price),
    city: location.city,
    country: location.country,
    propertyType: str(mapped.propertyType),
    beds: num(parseFloat(String(mapped.beds ?? ''))),
    baths: num(parseFloat(String(mapped.baths ?? ''))),
    sqft: num(parseFloat(String(mapped.sqft ?? '').replace(',', '.'))),
    imageUrl,
    sourceUrl: raw.url ?? str(mapped.sourceUrl),
  };
};

export interface PreviewResult { previewId: string; items: PreviewListing[]; fetched: number }

/** How much of a feed one preview fetches. */
export interface PreviewPlan {
  /** At most this many listings; none = the whole feed. */
  limit?: number;
  /** Leave out the listings already imported, so `limit` counts only new ones (the next batch). */
  newOnly?: boolean;
}

/** Adapters that pass over `skip` themselves, before reading any listing page. */
const SKIPPING_ADAPTERS = new Set(['htmlScrape', 'jsonLd']);

/** Fetch the feed for the plan; with `newOnly`, only listings not imported yet. */
const fetchForPlan = async (
  source: IListingSource,
  plan: PreviewPlan,
  onProgress?: FetchOptions['onProgress'],
  pageCache?: PageCache,
  signal?: AbortSignal
): Promise<RawListing[]> => {
  const adapter = getAdapter(source);
  if (!plan.newOnly) return adapter.fetchListings(source, { limit: plan.limit, onProgress, pageCache, signal });
  const skip = await knownListingIds(source);
  // Feeds read in one go (JSON, XML, RSS) are cheap: fetch past the known ones, then drop them.
  const limit = SKIPPING_ADAPTERS.has(source.adapterType) || plan.limit === undefined ? plan.limit : plan.limit + skip.size;
  const raws = await adapter.fetchListings(source, { limit, skip, onProgress, pageCache, signal });
  return raws.filter((r) => !skip.has(r.id) && !(r.url && skip.has(r.url))).slice(0, plan.limit);
};

/**
 * Fetch the listings for review. With a `pageCache` (an unfinished earlier
 * fetch), pages it already read are not fetched again.
 */
export const previewSource = async (
  source: IListingSource,
  plan: PreviewPlan,
  onProgress?: FetchOptions['onProgress'],
  pageCache?: PageCache,
  signal?: AbortSignal
): Promise<PreviewResult> => {
  const allRaws = await fetchForPlan(source, plan, onProgress, pageCache, signal);
  throwIfCancelled(signal);

  // Drop items whose fetched detail page has no real-estate content signals.
  // Items without detailHtml pass through (URL-based filtering already applied
  // upstream in the adapter). If the index card already extracted a title,
  // trust the adapter's filtering and don't drop it just because the detail
  // page doesn't display price/area visibly.
  const raws = allRaws.filter((raw) => {
    const html = (raw.raw as Record<string, unknown> | undefined)?.detailHtml;
    const hasTitle = Boolean(raw.raw?.title ?? raw.raw?.name ?? raw.raw?.naslov ?? raw.raw?.naziv);
    return typeof html === 'string' ? isLikelyListingHtml(html, hasTitle) : true;
  });

  const existingIds = new Set<string>();
  if (raws.length > 0) {
    const existing = await Property.find({
      source: source.slug,
      sourceListingId: { $in: raws.map((r) => r.id) },
    })
      .select('sourceListingId')
      .lean();
    for (const e of existing) existingIds.add(e.sourceListingId as string);
  }

  const items: PreviewListing[] = raws.map((raw) => ({
    ...extractPreviewItem(raw, source),
    isNew: !existingIds.has(raw.id),
  }));

  const previewId = createSession(String(source._id), items, raws);
  return { previewId, items, fetched: raws.length };
};
