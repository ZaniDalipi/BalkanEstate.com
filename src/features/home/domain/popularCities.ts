import type { CityMarketData } from '@/src/shared/types';
import { shuffled } from './shuffle';

/** A seed city: no figures, so the card shows the name and country only. */
const seed = (id: string, city: string, country: string, countryCode: string, marketTrend: CityMarketData['marketTrend']): CityMarketData => ({
  _id: id, city, country, countryCode, listingsCount: 0, marketTrend, featured: true, displayOrder: 99,
  avgPricePerSqm: 0, medianPrice: 0, priceGrowthYoY: 0, priceGrowthMoM: 0, averageDaysOnMarket: 0, soldLastMonth: 0,
  demandScore: 0, rentalYield: 0, investmentScore: 0, topNeighborhoods: [], highlights: [], lastUpdated: '', dataSource: 'manual',
});

/**
 * Static seed cities for Balkan countries that may have no API coverage yet.
 * They fill gaps so the grid always shows geographic diversity
 * (listingsCount 0, so the card omits the count and trend).
 */
export const STATIC_CITY_SEEDS: readonly CityMarketData[] = [
  seed('seed-bgd', 'Belgrade', 'Serbia', 'RS', 'stable'),
  seed('seed-nsad', 'Novi Sad', 'Serbia', 'RS', 'stable'),
  seed('seed-bdv', 'Budva', 'Montenegro', 'ME', 'rising'),
  seed('seed-ktr', 'Kotor', 'Montenegro', 'ME', 'rising'),
  seed('seed-pdg', 'Podgorica', 'Montenegro', 'ME', 'stable'),
  seed('seed-skp', 'Skopje', 'North Macedonia', 'MK', 'stable'),
  seed('seed-ohr', 'Ohrid', 'North Macedonia', 'MK', 'rising'),
  seed('seed-sjj', 'Sarajevo', 'Bosnia', 'BA', 'stable'),
  seed('seed-mst', 'Mostar', 'Bosnia', 'BA', 'stable'),
  seed('seed-zag', 'Zagreb', 'Croatia', 'HR', 'stable'),
  seed('seed-spl', 'Split', 'Croatia', 'HR', 'rising'),
  seed('seed-dbr', 'Dubrovnik', 'Croatia', 'HR', 'rising'),
  seed('seed-sof', 'Sofia', 'Bulgaria', 'BG', 'stable'),
];

/**
 * Pick `count` cities with as many countries as possible: one API city per
 * country first, then seed cities for countries not yet shown, then more API
 * cities. Random per call; the source of randomness can be injected.
 */
export function pickDiverseCities(apiCities: readonly CityMarketData[], count: number, random: () => number = Math.random): CityMarketData[] {
  const shuffledApi = shuffled(apiCities, random);
  const shuffledSeeds = shuffled(STATIC_CITY_SEEDS, random);
  const picked: CityMarketData[] = [];
  const seenCountries = new Set<string>();

  for (const city of shuffledApi) {
    if (picked.length >= count) break;
    if (!seenCountries.has(city.country)) {
      picked.push(city);
      seenCountries.add(city.country);
    }
  }
  for (const s of shuffledSeeds) {
    if (picked.length >= count) break;
    if (!seenCountries.has(s.country)) {
      picked.push(s);
      seenCountries.add(s.country);
    }
  }
  for (const city of shuffledApi) {
    if (picked.length >= count) break;
    if (!picked.includes(city)) picked.push(city);
  }
  return picked;
}
