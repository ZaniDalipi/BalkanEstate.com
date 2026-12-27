import { describe, expect, it } from 'vitest';
import type { Property } from '@/types';
import { readRange } from '../domain/numberRange';
import { countFilters, filterListings, filterOptions, NO_FILTERS, sortListings, type PortfolioFilters } from '../domain/portfolioFilters';

const home = (id: string, over: Partial<Property>): Property => ({ id, status: 'active', propertyType: 'apartment', city: 'Tirana', price: 100_000, sqft: 80, beds: 2, baths: 1, ...over } as Property);
const FLAT = home('flat', {});
const NEW_FLAT = home('new', { price: 169_335, sqft: 112.89, baths: 2, constructionStatus: 'under-construction' });
const VILLA = home('villa', { propertyType: 'villa', city: 'Durrës', price: 550_000, sqft: 333, beds: 4, baths: 3 });
const PLOT = home('plot', { propertyType: 'land', city: ' durres', price: 0, sqft: 1000, beds: undefined, baths: undefined });
const ALL = [FLAT, NEW_FLAT, VILLA, PLOT];

const ids = (filters: Partial<PortfolioFilters>) => filterListings(ALL, { ...NO_FILTERS, ...filters }).map(({ id }) => id);

describe('portfolio filters', () => {
  it.each<[Partial<PortfolioFilters>, string[]]>([
    [{}, ['flat', 'new', 'villa', 'plot']],
    [{ kind: 'villa' }, ['villa']],
    [{ city: 'Durres' }, ['villa', 'plot']],
    [{ beds: 2 }, ['flat', 'new', 'villa']],
    [{ baths: 2 }, ['new', 'villa']],
    [{ maxPrice: 200_000 }, ['flat', 'new']],
    [{ minPrice: 100_000, maxPrice: 100_000 }, ['flat']],
    [{ minSize: 100, maxSize: 400 }, ['new', 'villa']],
    [{ build: 'ready' }, ['flat', 'villa', 'plot']],
    [{ build: 'under-construction', kind: 'villa' }, []],
  ])('%j lists %j', (filters, expected) => expect(ids(filters)).toEqual(expected));

  it('counts a range as one filter', () => {
    expect(countFilters(NO_FILTERS)).toBe(0);
    expect(countFilters({ ...NO_FILTERS, minPrice: 1, maxPrice: 2, maxSize: 3, beds: 1 })).toBe(3);
  });

  it('offers only what there is to choose between', () => {
    expect(filterOptions(ALL)).toEqual({ kinds: ['apartment', 'villa', 'land'], cities: ['durres', 'Tirana'], beds: true, baths: true, builds: true });
    expect(filterOptions([PLOT])).toMatchObject({ kinds: ['land'], beds: false, baths: false, builds: false });
  });

  it('sorts by price with "on request" last both ways, and leaves the list itself alone', () => {
    const order = (sort: Parameters<typeof sortListings>[1]) => sortListings(ALL, sort).map(({ id }) => id);
    expect(order('price-asc')).toEqual(['flat', 'new', 'villa', 'plot']);
    expect(order('price-desc')).toEqual(['villa', 'new', 'flat', 'plot']);
    expect(order('size-desc')).toEqual(['plot', 'villa', 'new', 'flat']);
    expect(order('newest')).toEqual(ALL.map(({ id }) => id));
  });

  it('refuses a range that ends before it starts', () => {
    expect(readRange('100', '50')).toEqual({ ok: false });
    expect(readRange('', '50')).toEqual({ ok: true, value: { min: null, max: 50 } });
    expect(readRange('0', '')).toEqual({ ok: true, value: { min: null, max: null } });
  });
});
