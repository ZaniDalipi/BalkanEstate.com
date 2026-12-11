import type { AmenityCategory, NeighbourhoodFacts } from '@/src/shared/types/suburb.types';

/** UI locale → Wikipedia edition. Montenegrin readers get the Serbian edition. */
const WIKI_LANG_FOR_LOCALE: Record<string, string> = { me: 'sr' };

/** The summary in the reader's language, else English, else whatever there is. */
export function pickSummary(
  summaries: NeighbourhoodFacts['summaries'],
  uiLanguage: string,
): NeighbourhoodFacts['summaries'][number] | null {
  const base = uiLanguage.split('-')[0];
  const wanted = WIKI_LANG_FOR_LOCALE[base] ?? base;
  return summaries.find(s => s.lang === wanted)
    ?? summaries.find(s => s.lang === 'en')
    ?? summaries[0]
    ?? null;
}

/** The facts for a neighbourhood, matched by the name the list and map share. */
export function factsFor(all: readonly NeighbourhoodFacts[] | undefined, name: string): NeighbourhoodFacts | null {
  return all?.find(f => f.name === name) ?? null;
}

/** Display order of the amenity tiles; beaches only where a city has any. */
export const AMENITY_ORDER: readonly AmenityCategory[] = [
  'education', 'healthcare', 'groceries', 'dining', 'parks', 'transit', 'beaches',
];

export function visibleAmenities(counts: NeighbourhoodFacts['amenities']): Array<[AmenityCategory, number]> {
  if (!counts) return [];
  return AMENITY_ORDER
    .filter(key => key !== 'beaches' || counts.beaches > 0)
    .map(key => [key, counts[key] ?? 0]);
}

/** People per km², rounded; null when either side is unknown or the area is tiny. */
export function populationDensity(facts: Pick<NeighbourhoodFacts, 'population' | 'areaKm2'>): number | null {
  if (!facts.population || facts.areaKm2 < 0.05) return null;
  return Math.round(facts.population / facts.areaKm2);
}
