/**
 * A listing's own 360° rooms. The form uploads each picture as soon as it is
 * chosen (a draft, like listing photos) and names them when the listing is
 * saved; here the names are matched with the pictures the owner really uploaded.
 */
import crypto from 'crypto';
import { isMediaStorageConfigured } from '../../../services/mediaService';
import { AppError } from '../../../shared/http';
import { parseListingRooms, removedPictures } from '../domain/listingTour';
import { MAX_ROOM_NAME, MAX_TOUR_ROOMS, MIN_PANORAMA_WIDTH, type TourRoom } from '../domain/tourRooms';
import { ownTourPictures } from '../infrastructure/tourPictures';
import { discardPanorama, storePanorama, type StoredPanorama } from './storePanorama';

export const addListingPanorama = async (ownerId: string, file: Buffer | undefined): Promise<StoredPanorama> => {
  if (!file) throw AppError.badRequest('NO_IMAGES', 'No file uploaded', 'panorama');
  if (!isMediaStorageConfigured()) throw new AppError(503, 'STORAGE_NOT_CONFIGURED', 'Image upload service not configured');
  const stored = await storePanorama(file, { userId: ownerId, type: 'property-tour' });
  if (stored.ok === true) return stored.value;
  if (stored.problem === 'PANORAMA_SHAPE') throw AppError.badRequest('PANORAMA_SHAPE', 'A 360° picture is twice as wide as it is high', 'panorama');
  throw new AppError(400, 'PANORAMA_SMALL', 'The 360° picture is too small', 'panorama', { params: { min: MIN_PANORAMA_WIDTH } });
};

const REFUSALS = {
  rooms: `A tour is a list of at most ${MAX_TOUR_ROOMS} different rooms`,
  kind: 'One of the 360° rooms has an unknown kind',
  name: `A room name has at most ${MAX_ROOM_NAME} characters`,
  spot: 'One of the 360° rooms has an invalid place on the floor plan',
} as const;

interface ListingTourSource {
  ownerId: string;
  /** Absent for a listing being created. */
  listingId?: string;
  /** How many floor plans the listing will have. */
  floors: number;
  current?: readonly TourRoom[];
}

/** The rooms to store for what the form sent; `undefined` when it sent none, which leaves the tour as it is. */
export const listingTourFrom = async (
  body: unknown,
  { ownerId, listingId, floors, current = [] }: ListingTourSource
): Promise<{ ok: true; value: TourRoom[] | undefined } | { ok: false; error: string }> => {
  if (body === undefined) return { ok: true, value: undefined };
  const parsed = parseListingRooms(body, floors);
  if (parsed.ok === false) return { ok: false, error: REFUSALS[parsed.field] };
  const known = new Map(current.map((r) => [r.publicId, r]));
  const pictures = await ownTourPictures(parsed.value.map((r) => r.publicId).filter((id) => !known.has(id)), ownerId, listingId);
  const value: TourRoom[] = [];
  for (const { publicId, ...said } of parsed.value) {
    const before = known.get(publicId);
    const picture = before ?? pictures.get(publicId);
    if (!picture) return { ok: false, error: 'One of the 360° pictures is no longer there; upload it again' };
    value.push({ id: before?.id ?? crypto.randomUUID(), ...said, url: picture.url, publicId, width: picture.width, height: picture.height });
  }
  return { ok: true, value };
};

/** After a listing was saved: delete the pictures of the rooms that were taken out. */
export const dropRemovedRooms = async (before: readonly TourRoom[], after: readonly TourRoom[]): Promise<void> => {
  await Promise.all(removedPictures(before, after).map(discardPanorama));
};
