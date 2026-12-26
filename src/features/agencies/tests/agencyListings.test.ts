import { describe, expect, it } from 'vitest';
import { cardsOnPage, countOf, isNarrowed, isPriceRangeReversed, listingsRequest, NO_FILTERS, offersBothKinds, totalListings, type ListingChoice } from '../domain/agencyListings';

const ALL: ListingChoice = { status: 'active', kind: 'all', page: 1, sort: 'newest', ...NO_FILTERS };
const COUNTS = { active: { sale: 313, rent: 269 }, sold: { sale: 2, rent: 0 }, rented: { sale: 0, rent: 0 } };

describe('listingsRequest', () => {
  it('asks for twenty at a time and only for what was chosen', () => {
    expect(listingsRequest(ALL)).toBe('status=active&page=1&limit=20');
    const asked = listingsRequest({ ...ALL, kind: 'rent', page: 3, sort: 'price_asc', q: ' durres ', type: 'villa', minPrice: 100, maxPrice: 900, beds: 2 });
    expect(Object.fromEntries(new URLSearchParams(asked))).toEqual({
      status: 'active', page: '3', limit: '20', listingType: 'rent', sortBy: 'price_asc', query: 'durres', propertyType: 'villa', minPrice: '100', maxPrice: '900', beds: '2',
    });
  });
});

it('counts by status and kind', () => {
  expect([countOf(COUNTS, 'active'), countOf(COUNTS, 'active', 'rent'), totalListings(COUNTS)]).toEqual([582, 269, 584]);
  expect(offersBothKinds(COUNTS)).toBe(true);
  expect(offersBothKinds({ ...COUNTS, active: { sale: 1, rent: 0 } })).toBe(false);
});

it('expects a full page, and what is left on the last', () => {
  expect(cardsOnPage(COUNTS, ALL)).toBe(20);
  expect(cardsOnPage(COUNTS, { ...ALL, page: 30 })).toBe(2);
  expect(cardsOnPage(undefined, ALL)).toBe(6);
});

it('knows a narrowed list and a reversed price range', () => {
  expect(isNarrowed({ ...ALL, kind: 'rent', sort: 'price_asc', q: ' ' })).toBe(false);
  expect(isNarrowed({ ...ALL, beds: 2 })).toBe(true);
  expect(isPriceRangeReversed({ minPrice: 5, maxPrice: 4 })).toBe(true);
  expect(isPriceRangeReversed({ minPrice: 5, maxPrice: null })).toBe(false);
});
