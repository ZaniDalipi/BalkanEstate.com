import { getCountryCities, normalizePlaceName } from '@/src/shared/geo';
import { projectLngLat, arcPath, type Point } from './mapProjection';

export interface CityNode {
  name: string;
  point: Point;
  /** Live listings in this city (0 when none are known). */
  listings: number;
}

const MAX_NODES = 40;
const FEATURED_FALLBACK = 5;

/**
 * The selected country's cities, from the app's own city catalogue, placed on
 * the map and ordered north to south. `counts` maps a normalised city name to
 * its live listings (from the market overviews); nothing is invented for a
 * city that is not in them.
 */
export function cityNodes(countryName: string, counts: ReadonlyMap<string, number>): CityNode[] {
  return getCountryCities(countryName)
    .slice(0, MAX_NODES)
    .map((c) => ({ name: c.name, point: projectLngLat(c.lng, c.lat), listings: counts.get(normalizePlaceName(c.name)) ?? 0 }))
    .sort((a, b) => a.point.y - b.point.y);
}

/** Cities worth linking: those with listings, else the catalogue's first few. */
export function featuredCities(nodes: readonly CityNode[], catalogueOrder: readonly string[]): CityNode[] {
  const listed = nodes.filter((n) => n.listings > 0);
  if (listed.length >= 2) return listed;
  const first = new Set(catalogueOrder.slice(0, FEATURED_FALLBACK));
  return nodes.filter((n) => first.has(n.name));
}

/** Curves from each featured city down to the next one south, bowed alternately. */
export function northSouthLinks(featured: readonly CityNode[]): Array<{ id: string; d: string }> {
  return featured.slice(1).map((to, i) => ({
    id: `${featured[i].name}>${to.name}`,
    d: arcPath(featured[i].point, to.point, i % 2 ? 0.25 : -0.25),
  }));
}

export const catalogueNames = (countryName: string): string[] => getCountryCities(countryName).map((c) => c.name);
