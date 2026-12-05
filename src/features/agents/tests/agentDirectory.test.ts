import { describe, expect, it } from 'vitest';
import {
  activeFilterCount, canClearFilters, directoryAgents, EMPTY_FILTERS, findListedAgent, matchesLocation,
  togglePropertyType, totalActiveListings, type DirectoryAgent,
} from '../domain/agentDirectory';

const COUNTRIES = { albania: { name: 'Albania', code: 'AL' }, 'north-macedonia': { name: 'North Macedonia', code: 'MK' } };
const a = (id: string, extra: Partial<DirectoryAgent> = {}): DirectoryAgent => ({ id, name: id, ...extra });
const search = (query = '', tab: 'all' | 'name' | 'location' | 'specialization' = 'all') => ({ query, tab, countries: COUNTRIES });

describe('matchesLocation', () => {
  it('matches the city, a service area, or a country by name or code', () => {
    expect(matchesLocation(a('x', { city: 'Tirana' }), 'tir', COUNTRIES)).toBe(true);
    expect(matchesLocation(a('x', { serviceAreas: ['Durres Beach'] }), 'durres', COUNTRIES)).toBe(true);
    expect(matchesLocation(a('x', { country: 'AL' }), 'albania', COUNTRIES)).toBe(true);
    expect(matchesLocation(a('x', { country: 'Croatia' }), 'albania', COUNTRIES)).toBe(false);
  });
});

describe('directoryAgents', () => {
  const agents = [
    a('low', { rating: 3, specializations: ['Residential'], licenseVerified: true }),
    a('high', { rating: 5, specializations: ['Luxury villas'], averageprice: 900000 }),
  ];

  it('orders by rating by default, licensed first when asked', () => {
    expect(directoryAgents(agents, search(), EMPTY_FILTERS, 'rating').map(x => x.id)).toEqual(['high', 'low']);
    expect(directoryAgents(agents, search(), EMPTY_FILTERS, 'licensed').map(x => x.id)).toEqual(['low', 'high']);
  });

  it('searches by tab', () => {
    expect(directoryAgents(agents, search('villas'), EMPTY_FILTERS, 'rating').map(x => x.id)).toEqual(['high']);
    expect(directoryAgents(agents, search('villas', 'name'), EMPTY_FILTERS, 'rating')).toEqual([]);
  });

  it('applies the filters', () => {
    expect(directoryAgents(agents, search(), { ...EMPTY_FILTERS, priceRange: 'luxury' }, 'rating').map(x => x.id)).toEqual(['high']);
    expect(directoryAgents(agents, search(), { ...EMPTY_FILTERS, licensedOnly: true }, 'rating').map(x => x.id)).toEqual(['low']);
    expect(directoryAgents(agents, search(), { ...EMPTY_FILTERS, minRating: 4 }, 'rating').map(x => x.id)).toEqual(['high']);
  });
});

describe('filter helpers', () => {
  it('counts every set filter; clearing ignores languages (no control for them)', () => {
    const f = { ...togglePropertyType(EMPTY_FILTERS, 'Luxury'), languages: ['en'], licensedOnly: true };
    expect(activeFilterCount(f)).toBe(3);
    expect(canClearFilters({ ...EMPTY_FILTERS, languages: ['en'] })).toBe(false);
    expect(togglePropertyType(togglePropertyType(EMPTY_FILTERS, 'Luxury'), 'Luxury').propertyTypes).toEqual([]);
  });

  it('finds a listed agent by any of its ids and sums active listings', () => {
    const list = [a('rec', { agentId: 'A-1', userId: 'u1', activeListings: 2 }), a('o', { activeListings: 3 })];
    expect(findListedAgent(list, 'u1')?.id).toBe('rec');
    expect(findListedAgent(list, 'nope')).toBeUndefined();
    expect(totalActiveListings(list)).toBe(5);
  });
});
