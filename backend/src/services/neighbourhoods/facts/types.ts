import type { AmenityCounts } from './amenityCategories';

/** Everything we know about one neighbourhood, each fact from a named source. */
export interface NeighbourhoodFacts {
  /** Same name as the suburb list and the map label. */
  name: string;
  /** Area of the drawn shape, km², 2 decimals. */
  areaKm2: number;
  /** True when the outline is estimated, so its area is too. */
  areaIsEstimated: boolean;
  population: number | null;
  populationSource: 'osm' | 'wikidata' | null;
  /** Counts inside the shape, from OpenStreetMap; null when that lookup failed. */
  amenities: AmenityCounts | null;
  /** Wikipedia summaries, English and/or the country's language. */
  summaries: Array<{ lang: string; text: string; url: string }>;
  image: { url: string; pageUrl: string } | null;
  osmUrl: string;
}
