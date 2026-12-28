/**
 * A listing's own 360° rooms, as the listing form sends them: which uploaded
 * picture (by storage key), which room it is and where it stands. The
 * picture's address and size are never taken from the form. Pure rules only.
 */
import { MAX_TOUR_ROOMS, parseRoomLabel, parseSpot, type Parsed, type TourRoom } from './tourRooms';

/** What the owner says about one uploaded picture. */
export type ListingRoomInput = Pick<TourRoom, 'kind' | 'name' | 'spot'> & { publicId: string };

const MAX_KEY = 500;

/** `floors` = how many floor plans the listing has; a room on a plan that is gone keeps no place. */
export const parseListingRooms = (body: unknown, floors: number): Parsed<ListingRoomInput[]> => {
  if (!Array.isArray(body) || body.length > MAX_TOUR_ROOMS) return { ok: false, field: 'rooms' };
  const value: ListingRoomInput[] = [];
  for (const item of body as unknown[]) {
    const raw = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    const { publicId } = raw;
    if (typeof publicId !== 'string' || !publicId || publicId.length > MAX_KEY || value.some((r) => r.publicId === publicId)) return { ok: false, field: 'rooms' };
    const label = parseRoomLabel(raw.kind, raw.name);
    if (label.ok === false) return label;
    const spot = parseSpot(raw.spot);
    if (spot.ok === false) return { ok: false, field: 'spot' };
    const placed = spot.value && (spot.value.floor ?? 0) < floors ? spot.value : undefined;
    value.push({ publicId, ...label.value, ...(placed ? { spot: placed } : {}) });
  }
  return { ok: true, value };
};

/** The pictures that `after` no longer uses. */
export const removedPictures = (before: readonly Pick<TourRoom, 'publicId'>[], after: readonly Pick<TourRoom, 'publicId'>[]): string[] => {
  const kept = new Set(after.map((r) => r.publicId));
  return before.map((r) => r.publicId).filter((id): id is string => !!id && !kept.has(id));
};
