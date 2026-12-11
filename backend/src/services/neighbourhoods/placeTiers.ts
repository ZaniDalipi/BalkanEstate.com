import type { PlaceTier } from './types';

/** OSM `place` values that name a part of a city, coarse to fine. */
const TIER_BY_KIND: Record<string, PlaceTier> = {
  borough: 0,
  city_district: 0,
  suburb: 0,
  quarter: 1,
  neighbourhood: 2,
  city_block: 2,
};

export const NEIGHBOURHOOD_PLACE_KINDS = Object.keys(TIER_BY_KIND);

/** The tier of a `place` value, or null when it is not a part of a city. */
export function placeTier(kind: string | undefined): PlaceTier | null {
  if (!kind) return null;
  return TIER_BY_KIND[kind] ?? null;
}
