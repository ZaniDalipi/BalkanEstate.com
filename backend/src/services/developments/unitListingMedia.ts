/**
 * What a unit borrows from its linked (primary) listing when it has none of
 * its own: the cover photo for its card and the floor plan. Pure, so the
 * public projection stays a thin wrapper over it.
 */

/** The listing fields the borrowing needs (a lean Property row). */
export interface ListingMediaSource {
  imageUrl?: string;
  images?: Array<{ url?: unknown } | null | undefined>;
  floorplanUrl?: string;
  floorplans?: Array<{ url?: unknown; label?: unknown } | null | undefined>;
}

export interface PlanLevel {
  url: string;
  label?: string;
}

const isUrl = (v: unknown): v is string => typeof v === 'string' && v.trim().length > 0;

/** The listing's cover: its cover image, else its first photo. */
export const listingCover = (l: ListingMediaSource | undefined): string | undefined => {
  if (!l) return undefined;
  if (isUrl(l.imageUrl)) return l.imageUrl;
  const first = (l.images ?? []).find((img) => isUrl(img?.url));
  return first ? (first.url as string) : undefined;
};

/** Every floor of the listing's plan, in order; the single legacy plan when it has no list. */
export const listingPlans = (l: ListingMediaSource | undefined): PlanLevel[] => {
  if (!l) return [];
  const levels = (l.floorplans ?? [])
    .filter((f): f is { url: string; label?: unknown } => !!f && isUrl(f.url))
    .map((f) => ({ url: f.url, ...(isUrl(f.label) ? { label: f.label } : {}) }));
  if (levels.length) return levels;
  return isUrl(l.floorplanUrl) ? [{ url: l.floorplanUrl }] : [];
};

/** A listing photo's place on its plan, when it has a well-formed one. */
export const listingPhotoSpot = (raw: unknown): { x: number; y: number; angle: number; floor?: number } | undefined => {
  if (!raw || typeof raw !== 'object') return undefined;
  const { x, y, angle, floor } = raw as Record<string, unknown>;
  if (![x, y, angle].every((n) => typeof n === 'number' && Number.isFinite(n))) return undefined;
  const level = typeof floor === 'number' && Number.isInteger(floor) && floor > 0 ? floor : undefined;
  return { x: x as number, y: y as number, angle: angle as number, ...(level ? { floor: level } : {}) };
};

/** The listing fields a unit takes its figures from (a lean Property row). */
export interface ListingFactsSource {
  listingType?: string;
  price?: unknown;
  /** "By negotiation": the listing shows no price. */
  isNegotiable?: unknown;
  beds?: unknown;
  baths?: unknown;
  sqft?: unknown;
  netArea?: unknown;
  grossArea?: unknown;
}

/** The figures a unit shows from its linked listing, which is authoritative for them. */
export interface ListingUnitFacts {
  beds?: number;
  baths?: number;
  /** The listing's total area; with it, the unit's own net/gross give way to the listing's. */
  area?: { totalArea: number; netArea?: number; grossArea?: number };
  /** A sale listing's asking price, in euros (listing prices are). A rent is no unit price. */
  price?: number;
  /** A sale listing "by negotiation": it shows no price, so neither does the unit. */
  priceWithheld?: true;
}

const positive = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined);
const count = (v: unknown): number | undefined => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : undefined);

/**
 * What the linked (primary) listing says about the apartment: beds, baths,
 * area and, for a sale, its price. Only what the listing actually states;
 * anything it leaves out keeps the unit's own value.
 */
export const listingUnitFacts = (l: ListingFactsSource | undefined): ListingUnitFacts => {
  if (!l) return {};
  const facts: ListingUnitFacts = {};
  const beds = count(l.beds);
  const baths = count(l.baths);
  if (beds !== undefined) facts.beds = beds;
  if (baths !== undefined) facts.baths = baths;
  const total = positive(l.sqft);
  if (total) {
    const net = positive(l.netArea);
    const gross = positive(l.grossArea);
    facts.area = { totalArea: total, ...(net ? { netArea: net } : {}), ...(gross ? { grossArea: gross } : {}) };
  }
  if (l.listingType === 'sale' && l.isNegotiable === true) {
    facts.priceWithheld = true;
    return facts;
  }
  const price = l.listingType === 'sale' ? positive(l.price) : undefined;
  if (price) facts.price = Math.round(price);
  return facts;
};
