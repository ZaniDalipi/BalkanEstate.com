import { describe, it, expect } from 'vitest';
import type { CityMarketData } from '@/src/shared/types';
import type { SuburbEntry } from '@/src/shared/types/suburb.types';
import {
  budgetArea, budgetHomeKind, cityFigures, countryPriceBars, demandBand, healthBand, investmentBand,
  rentalIncome, safeFormatDate, safeNum, signed, trendTone,
} from '../domain/cityMetrics';
import { boundsFromBoundingBox, boundsFromRing } from '../domain/searchBounds';
import { isNonLatin, labelHtml, lerpHex, paletteColor, priceRange, priceToColor } from '../domain/suburbMapColors';
import { describeShape, matchSuburb, normalizeForMatch, pointInRing, suburbsCenter } from '../domain/suburbMatching';
import { demandLevel, investmentGrade, rankLabel, rankMedal, versusAverage } from '../domain/suburbProfile';
import { citiesInCountry, countriesOf, exploreTotals, latestUpdate } from '../domain/exploreCities';
import { wikipediaTitles } from '../data/wikipediaImage';

const city = (o: Partial<CityMarketData> = {}): CityMarketData => ({
  _id: 'c', city: 'Tirana', country: 'Albania', countryCode: 'AL', avgPricePerSqm: 2400, medianPrice: 168000,
  priceGrowthYoY: 9, priceGrowthMoM: 0.7, averageDaysOnMarket: 38, listingsCount: 120, soldLastMonth: 8,
  demandScore: 82, rentalYield: 5.4, investmentScore: 78, topNeighborhoods: [], marketTrend: 'rising',
  highlights: [], lastUpdated: '2026-09-01T00:00:00.000Z', dataSource: 'gemini', featured: true, displayOrder: 0, ...o,
});

const suburb = (name: string, lat: number, lng: number, nameLocal?: string): SuburbEntry => ({
  name, ...(nameLocal ? { nameLocal } : {}), center: { lat, lng },
  polygon: { type: 'Polygon', coordinates: [[[lng - 0.01, lat - 0.01], [lng + 0.01, lat - 0.01], [lng + 0.01, lat + 0.01], [lng - 0.01, lat + 0.01]]] },
  rank: 1,
  stats: {
    avgPricePerSqm: 2000, priceVsCityAvg: 0, priceGrowthYoY: 0, medianPrice: 0, rentalYield: 0, demandScore: 0,
    listingsCount: 0, daysOnMarket: 0, propertyMix: { apartments: 0, houses: 0, commercial: 0 }, highlights: [],
  },
});

describe('cityMetrics', () => {
  it('turns missing or broken numbers into the fallback', () => {
    expect(safeNum(undefined)).toBe(0);
    expect(safeNum('12')).toBe(12);
    expect(safeNum(Number.NaN, 1)).toBe(1);
    expect(safeNum(Infinity)).toBe(0);
  });

  it('formats dates, with a dash for missing or invalid ones', () => {
    expect(safeFormatDate('2026-09-01T12:00:00.000Z')).toBe('September 1, 2026');
    expect(safeFormatDate(null)).toBe('—');
    expect(safeFormatDate('nope')).toBe('—');
  });

  it('scores market health from demand, investment, yield and growth', () => {
    expect(cityFigures(city()).healthScore).toBe(78);
    const zero = cityFigures(city({ avgPricePerSqm: 0, demandScore: 140, investmentScore: -5, rentalYield: 0, priceGrowthYoY: -20 }));
    expect(zero.avgPrice).toBe(0); // safeNum keeps a real 0; only non-numbers fall back to 1
    expect(zero.demandScore).toBe(100);
    expect(zero.investmentScore).toBe(0);
    expect(zero.healthScore).toBe(30);
  });

  it('bands demand, investment and health at their thresholds', () => {
    expect([70, 40, 39].map((s) => demandBand(s).labelKey)).toEqual(['cityCard.demandHigh', 'cityCard.demandMedium', 'cityCard.demandLow']);
    expect([70, 40, 39].map((s) => investmentBand(s).labelDefault)).toEqual(['Excellent', 'Good', 'Fair']);
    expect([75, 50, 25, 24].map((s) => healthBand(s).ring)).toEqual(['stroke-green-500', 'stroke-blue-500', 'stroke-amber-500', 'stroke-red-500']);
    expect(trendTone('declining')).toEqual({ classes: 'text-red-600 bg-red-50', icon: 'trendDown', labelKey: 'trends.declining' });
    expect(signed(3)).toBe('+3');
    expect(signed(-2)).toBe('-2');
  });

  it('works out budgets and rent', () => {
    expect(budgetArea(50000, 2400)).toEqual({ sqm: 21, barWidth: (21 / 104) * 100 });
    expect(budgetHomeKind(34).key).toBe('dashboard.budgetStudio');
    expect(budgetHomeKind(110).key).toBe('dashboard.budgetHouse');
    expect(rentalIncome(100000, 5.4)).toEqual({ annual: 5400, monthly: 450 });
  });

  it('ranks the country\'s cities by price with an 8 % minimum bar', () => {
    const bars = countryPriceBars([city({ city: 'A', avgPricePerSqm: 100 }), city({ city: 'B', avgPricePerSqm: 2000 })]);
    expect(bars.map((b) => [b.city.city, b.barWidth])).toEqual([['B', 100], ['A', 8]]);
  });
});

describe('searchBounds', () => {
  it('reads a Nominatim bounding box as south, north, west, east', () => {
    expect(JSON.parse(boundsFromBoundingBox(['41.2', '41.4', '19.7', '19.9']) as string)).toEqual({
      _southWest: { lat: 41.2, lng: 19.7 }, _northEast: { lat: 41.4, lng: 19.9 },
    });
    expect(boundsFromBoundingBox(undefined)).toBeNull();
  });

  it('takes the extremes of a [lon, lat] ring', () => {
    expect(JSON.parse(boundsFromRing([[19.8, 41.3], [19.84, 41.34], [19.81, 41.29]]) as string)).toEqual({
      _southWest: { lat: 41.29, lng: 19.8 }, _northEast: { lat: 41.34, lng: 19.84 },
    });
    expect(boundsFromRing([])).toBeNull();
  });
});

describe('suburbMapColors', () => {
  it('cycles the palette and blends the heat scale', () => {
    expect(paletteColor(15)).toBe(paletteColor(0));
    expect(lerpHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(priceToColor(5, 5, 5)).toBe('#f0842c');
    expect(priceToColor(0, 0, 100)).toBe('#fde8d8');
    expect(priceToColor(100, 0, 100)).toBe('#c0392b');
    expect(priceRange([2000, 3000], 2500)).toEqual({ min: 1750, max: 3250 });
  });

  it('shows the Latin name under a name in another script', () => {
    expect(isNonLatin('Нови Београд')).toBe(true);
    expect(isNonLatin('Žabljak')).toBe(false);
    expect(labelHtml('Нови Београд', 'New Belgrade', 2100)).toBe(
      '<div class="mlabel-name">Нови Београд</div><div class="mlabel-sub">New Belgrade</div><div class="mlabel-price">€2,100/m²</div>',
    );
    expect(labelHtml('', 'Center', null)).toBe('<div class="mlabel-name">Center</div>');
  });
});

describe('suburbMatching', () => {
  const list = [suburb('Center', 44.8, 20.46), suburb('Center East', 44.81, 20.5), suburb('Stari Grad', 44.82, 20.45, 'Stari grad')];

  it('normalises accents and punctuation', () => {
    expect(normalizeForMatch('  Žabljak-Centar ')).toBe('zabljak centar');
    expect(normalizeForMatch('Центар')).toBe('');
  });

  it('prefers an exact name over a loose one', () => {
    expect(matchSuburb(['Center'], list)?.name).toBe('Center');
    expect(matchSuburb(['center east'], list)?.name).toBe('Center East');
    expect(matchSuburb(['Stari Grad Municipality'], list)?.name).toBe('Stari Grad');
    expect(matchSuburb(['Zemun'], list)).toBeUndefined();
  });

  it('falls back to the shape containing a centre', () => {
    const ring = [[20.44, 44.79], [20.48, 44.79], [20.48, 44.83], [20.44, 44.83]];
    expect(pointInRing(44.8, 20.46, ring)).toBe(true);
    expect(pointInRing(45, 20.46, ring)).toBe(false);
    const props = describeShape({ geometry: { type: 'MultiPolygon', coordinates: [[ring]] }, properties: { name: 'Zemun' } }, 2, list);
    expect(props).toEqual({ suburbName: 'Center', osmName: 'Zemun', osmNameEn: null, pricePerSqm: 2000, featureIndex: 2, approximate: false });
  });

  it('centres the map on the neighbourhoods, or the Balkans when there are none', () => {
    expect(suburbsCenter([])).toEqual([42, 21]);
    expect(suburbsCenter([suburb('a', 40, 20), suburb('b', 42, 22)])).toEqual([41, 21]);
  });
});

describe('suburbProfile', () => {
  it('grades investment A–D', () => {
    expect(investmentGrade(6, 80, 10).grade).toBe('A'); // 60 + 32 + 20 = 112
    expect(investmentGrade(5, 63, 0).grade).toBe('B'); // 50 + 25.2 = 75.2
    expect(investmentGrade(3, 40, -5).grade).toBe('C'); // 30 + 16 = 46
    expect(investmentGrade(1, 10, 0)).toMatchObject({ grade: 'D', border: 'border-red-200' });
  });

  it('labels rank, price against the average and demand', () => {
    expect([1, 2, 3, 7].map(rankLabel)).toEqual(['Most Premium', '2nd Premium', '3rd Premium', '#7']);
    expect(rankMedal(4)).toBeNull();
    expect(versusAverage(6)).toEqual({ label: '+6% vs avg', color: 'text-red-500', cardTint: 'bg-red-50 border-red-100' });
    expect(versusAverage(0).label).toBe('City average');
    expect(demandLevel(39).fallback).toBe('Low');
  });
});

describe('exploreCities', () => {
  const cities = [city(), city({ city: 'Belgrade', country: 'Serbia', listingsCount: 80, priceGrowthYoY: 5, lastUpdated: '2026-10-01T00:00:00.000Z' })];

  it('filters by country and sums the hero figures', () => {
    expect(citiesInCountry(cities, 'all')).toHaveLength(2);
    expect(citiesInCountry(cities, 'Serbia').map((c) => c.city)).toEqual(['Belgrade']);
    expect(countriesOf(cities)).toEqual(['Albania', 'Serbia']);
    expect(exploreTotals(cities)).toEqual({ totalListings: 200, avgGrowth: 7 });
    expect(exploreTotals([])).toEqual({ totalListings: 0, avgGrowth: 0 });
  });

  it('dates the set by its freshest row', () => {
    expect(latestUpdate(cities)?.toISOString()).toBe('2026-10-01T00:00:00.000Z');
    expect(latestUpdate([city({ lastUpdated: 'never' })])).toBeNull();
  });
});

describe('wikipediaTitles', () => {
  it('tries the bare name, then with the country, then "(city)"', () => {
    expect(wikipediaTitles('Bar', 'Montenegro')).toEqual(['Bar', 'Bar, Montenegro', 'Bar (city)']);
  });
});
