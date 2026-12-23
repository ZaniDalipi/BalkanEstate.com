import { describe, expect, it } from 'vitest';
import type { CityMarketData } from '@/src/shared/types';
import { buildMarketInsights, findCityMarket, LISTING_TIPS } from '../domain/marketInsights';

const city = (over: Partial<CityMarketData>): CityMarketData => ({
  city: 'Skopje', avgPricePerSqm: 1650, averageDaysOnMarket: 40, priceGrowthYoY: 6,
  ...over,
} as CityMarketData);

describe('buildMarketInsights', () => {
  it('shows only general tips when there is no market data', () => {
    const cards = buildMarketInsights(null);
    expect(cards).toEqual(LISTING_TIPS);
    expect(cards.every((c) => c.highlight === undefined)).toBe(true);
  });

  it('adds a card for each real figure, formatted', () => {
    const cards = buildMarketInsights(city({}));
    expect(cards.filter((c) => c.kind === 'market').map((c) => c.highlight)).toEqual(['€1,650', '40', '+6%']);
  });

  it('leaves out figures the data does not have', () => {
    const cards = buildMarketInsights(city({ avgPricePerSqm: 0, averageDaysOnMarket: undefined as unknown as number }));
    expect(cards.filter((c) => c.kind === 'market').map((c) => c.highlight)).toEqual(['+6%']);
  });

  it('marks a price drop as down', () => {
    expect(buildMarketInsights(city({ priceGrowthYoY: -3 })).find((c) => c.highlight === '-3%')?.trend).toBe('down');
  });
});

describe('findCityMarket', () => {
  it('finds the listing city and never substitutes another', () => {
    const cities = [city({ city: 'Skopje' }), city({ city: 'Belgrade' })];
    expect(findCityMarket(cities, 'skopje')?.city).toBe('Skopje');
    expect(findCityMarket(cities, 'Ohrid')).toBeNull();
    expect(findCityMarket(cities, undefined)).toBeNull();
  });
});
