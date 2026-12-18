import { describe, expect, it } from 'vitest';
import type { PriceTable } from '@/src/features/market-pages';
import { findCityPrice } from '../../domain/explorerPrices';

const figures = (priceMedian: number | null, pricePerSqmMedian: number | null = null) => ({
  listingCount: 12, pricedCount: 10, priceMedian, pricePerSqmMedian, pricePerSqmCount: pricePerSqmMedian ? 8 : 0,
});

const TABLE: PriceTable = {
  generatedAt: '2026-12-01T00:00:00Z',
  minSample: 5,
  countries: [{
    slug: 'albania', name: 'Albania', code: 'AL', sale: figures(90_000), rent: figures(450),
    cities: [
      { slug: 'tirane', name: 'Tiranë', sale: figures(120_000, 1500), rent: figures(600, 9.5) },
      { slug: 'vlore', name: 'Vlorë', sale: figures(null), rent: figures(null) },
    ],
  }],
};

describe('findCityPrice', () => {
  it('gives the sale median and price per m² of a city', () => {
    expect(findCityPrice(TABLE, 'AL', 'Tiranë', 'sale')).toEqual({ median: 120_000, perSqm: 1500, sample: 10 });
  });

  it('gives the rent figures for the rent deal', () => {
    expect(findCityPrice(TABLE, 'AL', 'Tiranë', 'rent')).toEqual({ median: 600, perSqm: 9.5, sample: 10 });
  });

  it('matches the city name ignoring case and diacritics', () => {
    expect(findCityPrice(TABLE, 'AL', 'tirane', 'sale')?.median).toBe(120_000);
  });

  it('has nothing for a city below the minimum sample', () => {
    expect(findCityPrice(TABLE, 'AL', 'Vlorë', 'sale')).toBeNull();
  });

  it('has nothing for an unknown city or country', () => {
    expect(findCityPrice(TABLE, 'AL', 'Durrës', 'sale')).toBeNull();
    expect(findCityPrice(TABLE, 'RS', 'Tiranë', 'sale')).toBeNull();
  });
});
