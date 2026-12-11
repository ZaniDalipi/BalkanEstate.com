/**
 * Pick ONE level of neighbourhoods to draw.
 *
 * OSM nests places: a suburb holds quarters, a quarter holds neighbourhoods.
 * Drawing all of them would stack areas on top of each other, so this takes
 * the coarsest level that gives a readable map, then adds finer places only
 * where no coarser area already covers them.
 */

import { areaContains, kmBetween } from './planarGeometry';
import type { NeighbourhoodPlace, PlaceTier } from './types';

export const MIN_NEIGHBOURHOODS = 3;
export const MAX_NEIGHBOURHOODS = 60;

export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * One entry per name: OSM often has both a point and an area for the same
 * neighbourhood. The area wins (it has a real outline), then the coarser tier.
 */
export function dedupeByName(places: readonly NeighbourhoodPlace[]): NeighbourhoodPlace[] {
  const byName = new Map<string, NeighbourhoodPlace>();
  for (const place of places) {
    const key = normalizeName(place.name);
    if (!key) continue;
    const existing = byName.get(key);
    if (!existing || isBetter(place, existing)) byName.set(key, place);
  }
  return [...byName.values()];
}

function isBetter(candidate: NeighbourhoodPlace, current: NeighbourhoodPlace): boolean {
  if ((candidate.area != null) !== (current.area != null)) return candidate.area != null;
  if (candidate.tier !== current.tier) return candidate.tier < current.tier;
  return candidate.osmId < current.osmId;
}

/** Places of tier ≤ maxTier, dropping any that sit inside a coarser chosen area. */
function upToTier(places: readonly NeighbourhoodPlace[], maxTier: PlaceTier): NeighbourhoodPlace[] {
  const chosen: NeighbourhoodPlace[] = [];
  const sorted = places.filter(p => p.tier <= maxTier).sort((a, b) => a.tier - b.tier);
  for (const place of sorted) {
    const covered = chosen.some(c =>
      c.tier < place.tier && c.area != null && areaContains(c.area, place.center));
    if (!covered) chosen.push(place);
  }
  return chosen;
}

/** Keep the `limit` places nearest the city centre — the outskirts go first. */
function nearestToCentre(
  places: NeighbourhoodPlace[],
  centre: { lat: number; lng: number },
  limit: number,
): NeighbourhoodPlace[] {
  if (places.length <= limit) return places;
  return [...places]
    .sort((a, b) => kmBetween(a.center, centre) - kmBetween(b.center, centre))
    .slice(0, limit);
}

export function selectNeighbourhoodPlaces(
  places: readonly NeighbourhoodPlace[],
  cityCentre: { lat: number; lng: number },
): NeighbourhoodPlace[] {
  const unique = dedupeByName(places);
  const tiers: PlaceTier[] = [0, 1, 2];
  let fallback: NeighbourhoodPlace[] = [];

  for (const tier of tiers) {
    const set = upToTier(unique, tier);
    if (set.length >= MIN_NEIGHBOURHOODS) return nearestToCentre(set, cityCentre, MAX_NEIGHBOURHOODS);
    if (set.length > fallback.length) fallback = set;
  }
  return nearestToCentre(fallback, cityCentre, MAX_NEIGHBOURHOODS);
}
