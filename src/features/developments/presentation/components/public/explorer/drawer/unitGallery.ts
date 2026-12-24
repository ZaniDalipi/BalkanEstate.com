import type { PropertyImage } from '@/src/shared/types/models';
import type { LinkedListing, PublicUnit, UnitPhotoSpot } from '../../../../../domain/types';

/**
 * The photos to show for a unit: its own gallery first, then every photo of
 * its PRIMARY listing (not just any listing's), each once; with neither, that
 * listing's cover image. A listing photo keeps its place on the plan only when
 * the plan shown is the listing's own (`floorplanSource: 'listing'`).
 */
export function unitGallery(unit: UnitPhotoSource, primary?: LinkedListing): string[] {
  return unitPhotos(unit, primary).map((p) => p.url);
}

/** A photo of a unit with its room tag, when the listing tagged it (living_room, kitchen, …). */
export interface UnitPhoto {
  url: string;
  tag?: string;
  /** Where on the unit's floor plan this photo was taken. */
  floorplanSpot?: UnitPhotoSpot;
}

type UnitPhotoSource = Pick<PublicUnit, 'gallery' | 'floorplanSource'>;

/** {@link unitGallery} with each photo's room tag, so the showcase can label it. */
export function unitPhotos(unit: UnitPhotoSource, primary?: LinkedListing): UnitPhoto[] {
  const own: UnitPhoto[] = (unit.gallery ?? []).filter((g) => !!g.url).map((g) => (g.floorplanSpot ? { url: g.url, floorplanSpot: g.floorplanSpot } : { url: g.url }));
  const planIsListings = unit.floorplanSource === 'listing';
  const listing: UnitPhoto[] = (primary?.images ?? []).filter((i) => !!i.url).map((i) => ({
    url: i.url,
    ...(i.tag ? { tag: i.tag } : {}),
    ...(planIsListings && i.floorplanSpot ? { floorplanSpot: i.floorplanSpot } : {}),
  }));
  const seen = new Set<string>();
  const merged = [...own, ...listing].filter((p) => (seen.has(p.url) ? false : (seen.add(p.url), true)));
  if (merged.length) return merged;
  return primary?.imageUrl ? [{ url: primary.imageUrl }] : [];
}

/** Whether the unit has a photo or a plan to lead its details with. */
export const hasUnitMedia = (unit: Pick<PublicUnit, 'gallery' | 'floorplan' | 'floorplanSource'>, primary?: LinkedListing): boolean =>
  !!unit.floorplan?.url || unitPhotos(unit, primary).length > 0;

/**
 * The photos for the floor-plan viewer, when the developer placed any of them
 * on the plan (the viewer then shows a camera per photo); otherwise undefined.
 */
export const planViewerPhotos = (photos: readonly UnitPhoto[]): PropertyImage[] | undefined =>
  photos.some((p) => p.floorplanSpot)
    ? photos.map((p) => ({ url: p.url, tag: 'other', ...(p.floorplanSpot ? { floorplanSpot: p.floorplanSpot } : {}) }))
    : undefined;
