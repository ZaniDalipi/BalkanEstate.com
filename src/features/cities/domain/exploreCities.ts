/**
 * The explore page's summary of the city list: the country filter, the
 * hero totals and the freshest update.
 */

import type { CityMarketData } from '@/src/shared/types';

export const ALL_COUNTRIES = 'all';

export function citiesInCountry(cities: CityMarketData[], country: string): CityMarketData[] {
  return country === ALL_COUNTRIES ? cities : cities.filter((c) => c.country === country);
}

/** The countries present, sorted. */
export function countriesOf(cities: CityMarketData[]): string[] {
  return Array.from(new Set(cities.map((c) => c.country))).sort();
}

/** Listings across every city and the average year-on-year growth. */
export function exploreTotals(cities: CityMarketData[]): { totalListings: number; avgGrowth: number } {
  const totalListings = cities.reduce((sum, c) => sum + c.listingsCount, 0);
  const avgGrowth = cities.length > 0 ? cities.reduce((sum, c) => sum + c.priceGrowthYoY, 0) / cities.length : 0;
  return { totalListings, avgGrowth };
}

/** The freshest row's update time: the age a reader should judge the figures by. */
export function latestUpdate(cities: CityMarketData[]): Date | null {
  const timestamps = cities.map((c) => new Date(c.lastUpdated).getTime()).filter(Number.isFinite);
  return timestamps.length > 0 ? new Date(Math.max(...timestamps)) : null;
}
