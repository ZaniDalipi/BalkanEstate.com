import type { SuburbEntry } from '@/src/shared/types/suburb.types';

/** Price band of a neighbourhood against the city average, like a country groups its cities. */
export type NeighbourhoodTier = 'premium' | 'midrange' | 'affordable';
export type NeighbourhoodTierFilter = 'all' | NeighbourhoodTier;

export const TIER_FILTERS: readonly NeighbourhoodTierFilter[] = ['all', 'premium', 'midrange', 'affordable'];

/** More than this far from the city average (in %) leaves the mid-range band. */
export const TIER_THRESHOLD_PCT = 10;

export function priceTier(priceVsCityAvg: number): NeighbourhoodTier {
  if (priceVsCityAvg > TIER_THRESHOLD_PCT) return 'premium';
  if (priceVsCityAvg < -TIER_THRESHOLD_PCT) return 'affordable';
  return 'midrange';
}

/** The neighbourhoods in a band, most expensive first (rank 1 = most premium). */
export function filterByTier(suburbs: readonly SuburbEntry[], filter: NeighbourhoodTierFilter): SuburbEntry[] {
  const kept = filter === 'all' ? [...suburbs] : suburbs.filter(s => priceTier(s.stats.priceVsCityAvg) === filter);
  return kept.sort((a, b) => a.rank - b.rank);
}

export function tierCounts(suburbs: readonly SuburbEntry[]): Record<NeighbourhoodTierFilter, number> {
  const counts: Record<NeighbourhoodTierFilter, number> = { all: suburbs.length, premium: 0, midrange: 0, affordable: 0 };
  for (const s of suburbs) counts[priceTier(s.stats.priceVsCityAvg)] += 1;
  return counts;
}

export interface NeighbourhoodSummary {
  count: number;
  /** Cheapest and dearest €/m²; null when no neighbourhood has a price. */
  priceRange: { min: number; max: number } | null;
  /** Mean year-on-year growth, one decimal; null when there are none. */
  avgGrowth: number | null;
}

/** The figures for the banner above the cards. Prices of 0 or less are missing, not free. */
export function summarizeNeighbourhoods(suburbs: readonly SuburbEntry[]): NeighbourhoodSummary {
  const prices = suburbs.map(s => s.stats.avgPricePerSqm).filter(p => Number.isFinite(p) && p > 0);
  const growths = suburbs.map(s => s.stats.priceGrowthYoY).filter(Number.isFinite);
  return {
    count: suburbs.length,
    priceRange: prices.length ? { min: Math.min(...prices), max: Math.max(...prices) } : null,
    avgGrowth: growths.length
      ? Math.round((growths.reduce((sum, g) => sum + g, 0) / growths.length) * 10) / 10
      : null,
  };
}

/** Demand score → the same three levels the city cards use. */
export function demandLevel(score: number): 'high' | 'medium' | 'low' {
  if (score >= 70) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}
