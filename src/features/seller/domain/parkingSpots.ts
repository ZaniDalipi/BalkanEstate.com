import { typeHasAttribute } from '@/shared/property/typeAttributes';

/**
 * How a listing's parking count is asked for.
 *
 * - `sold`: the listing *is* parking (a garage, a space); the count is how
 *   many spaces are for sale, and it is always asked.
 * - `included`: a home or premises that may come with spots; the seller first
 *   says whether it has any, then how many.
 * - `none`: the type has no parking count (land).
 */
export type ParkingSpotsMode = 'sold' | 'included' | 'none';

/**
 * Most spots a home or premises lists as included. A larger number is a typo
 * or a car park, which is listed as its own parking listing.
 */
export const MAX_INCLUDED_PARKING_SPOTS = 50;

/** Spots assumed when the seller first says the listing has parking. */
export const DEFAULT_INCLUDED_PARKING_SPOTS = 1;

export const parkingSpotsMode = (propertyType: unknown): ParkingSpotsMode => {
  if (propertyType === 'parking') return 'sold';
  return typeHasAttribute(propertyType, 'parking') ? 'included' : 'none';
};

/** A count read from the form or the API: anything not a positive number is "none". */
export const hasParkingSpots = (spots: unknown): boolean =>
  typeof spots === 'number' && Number.isFinite(spots) && spots > 0;

/**
 * The count after the seller answers "does it have parking?".
 *
 * Turning parking on keeps a count already entered (switching back and forth
 * must not lose "3"), and otherwise starts at one spot. Turning it off stores
 * zero, which the API keeps and the listing page does not print.
 */
export const spotsAfterToggle = (hasParking: boolean, currentSpots: unknown): number => {
  if (!hasParking) return 0;
  return hasParkingSpots(currentSpots)
    ? Math.min(Math.trunc(currentSpots as number), MAX_INCLUDED_PARKING_SPOTS)
    : DEFAULT_INCLUDED_PARKING_SPOTS;
};
