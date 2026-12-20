import { typeHasAttribute } from '@/src/shared/property/typeAttributes';
import { countAfterToggle } from './extraSpaces';

/**
 * How a listing's parking count is asked for.
 *
 * - `sold`: the listing *is* parking (a garage, a space); the count is how
 *   many spaces are for sale, and it is always asked.
 * - `included`: a home or premises that may come with spots; the seller first
 *   says whether it has any, then how many and how big.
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
 * The count after the seller answers "does it have parking?": keeps a count
 * already entered, otherwise starts at one spot; off stores zero.
 */
export const spotsAfterToggle = (hasParking: boolean, currentSpots: unknown): number =>
  countAfterToggle(hasParking, currentSpots, MAX_INCLUDED_PARKING_SPOTS);
