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
