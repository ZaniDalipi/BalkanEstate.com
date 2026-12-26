/**
 * Searching inside an agency's or agent's listings, the way people type: what
 * they remember, in their own language, with numbers written any way.
 */

import { describe, expect, it } from 'vitest';
import type { Property } from '@/types';
import { countVocabulary, listingFacts, type Say } from '../domain/listingFacts';
import { readPortfolioQuery } from '../domain/portfolioQuery';
import { searchPortfolio } from '../domain/portfolioSearch';

const property = (over: Partial<Property>): Property => ({
  sellerId: 'agent-1', listingType: 'sale', status: 'active', price: 0, address: '', city: 'Tirana', country: 'Albania', sqft: 0, yearBuilt: 0,
  description: '', specialFeatures: [], materials: [], amenities: [], propertyType: 'apartment', ...over,
} as Property);

const LISTINGS = [
  property({
    id: 'flat', title: 'Shitet Apartament 2+1, 86 m²', address: 'Rruga e Kavajës 12', price: 98000, beds: 2, livingRooms: 1, baths: 1, sqft: 86,
    floorNumber: 3, totalFloors: 8, yearBuilt: 2020, propertyId: 'BE-104', hasElevator: true, furnishing: 'furnished', description: 'Pranë liqenit artificial.',
  }),
  property({
    id: 'villa', title: 'Porto Lalzi Vilë', city: 'Durrës', propertyType: 'luxury-villa', price: 650000, beds: 4, baths: 3, sqft: 320, landArea: 500,
    hasPool: true, viewType: 'sea', heatingType: 'heat-pump', amenities: ['Smart home'], seller: { type: 'agent', name: 'Arta Hoxha', phone: '' },
  }),
  property({ id: 'rental', title: 'Studio me qira', listingType: 'rent', price: 450, beds: 1, sqft: 38, orientation: 'southEast', hasBalcony: true, balconies: 2 }),
  property({ id: 'land', title: 'Tokë Liqeni i Thatë', propertyType: 'land', price: 120000, sqft: 1200, propertyId: 'BE-105' }),
  property({ id: 'belgrade', title: 'Stan na Vračaru', city: 'Belgrade', country: 'Serbia', price: 210000, beds: 3, sqft: 97, status: 'sold', heatingType: 'gas', furnishing: 'unfurnished' }),
];

const ENGLISH: Say = (_key, english) => english;
const SERBIAN: Say = (key, english) =>
  ({ 'property:features.bedrooms': 'Спаваће собе', 'property:features.floor': 'Спрат', 'property:amenities.pool': 'Базен', 'property:types.land': 'Земљиште', 'common:countryByCode.RS': 'Србија' })[key] ?? english;

const find = (typed: string, say = ENGLISH, listings = LISTINGS) =>
  searchPortfolio(listings.map((listing) => ({ property: listing, facts: listingFacts(listing, say) })), readPortfolioQuery(typed, countVocabulary(say)))
    .map((listing) => listing.property.id);

describe('searching a portfolio', () => {
  it('leaves the list alone when nothing was typed', () => {
    expect(find('')).toHaveLength(5);
    expect(find('  € ')).toHaveLength(5);
  });

  it.each([
    ['durres', ['villa']],
    ['Rruga e Kavajes', ['flat']],
    ['BE-105', ['land']],
    ['be 104', ['flat']],
    ['Београд', ['belgrade']],
    ['Serbia', ['belgrade']],
    ['Arta', ['villa']],
  ])('finds the place, reference or person: %s', (typed, ids) => {
    expect(find(typed)).toEqual(ids);
  });

  it.each([
    ['flat', ['flat', 'rental', 'belgrade']],
    ['villa', ['villa']],
    ['land', ['land']],
    ['for rent', ['rental']],
    ['sold', ['belgrade']],
    ['pool', ['villa']],
    ['sea view', ['villa']],
    ['heat pump', ['villa']],
    ['smart home', ['villa']],
    ['lift', ['flat']],
    ['balcony', ['rental']],
    ['south east', ['rental']],
    ['furnished', ['flat']],
    ['studio', ['rental']],
    ['ready 2020', []],
    ['built 2020', ['flat']],
  ])('finds the attribute: %s', (typed, ids) => {
    expect(find(typed)).toEqual(ids);
  });

  it.each([
    ['2+1', ['flat']],
    ['2 bedrooms', ['flat']],
    ['3 bed', ['belgrade']],
    ['2+ bedrooms', ['flat', 'villa', 'belgrade']],
    ['at least 3 bedrooms', ['villa', 'belgrade']],
    ['2-3 rooms', ['flat', 'belgrade']],
    ['floor 3', ['flat']],
    ['3rd floor', ['flat']],
    ['8 floors', ['flat']],
    ['2 bedrooms tirana', ['flat']],
  ])('counts rooms and floors: %s', (typed, ids) => {
    expect(find(typed)).toEqual(ids);
  });

  it.each([
    ['98000', ['flat']],
    ['98k', ['flat']],
    ['98.000 €', ['flat']],
    ['€98 000', ['flat']],
    ['under 100k', ['flat', 'rental']],
    ['under 500 €', ['flat', 'rental', 'land', 'belgrade']],
    ['nën 100.000 euro', ['flat', 'rental']],
    ['100k - 250k', ['land', 'belgrade']],
    ['100-250k', ['land', 'belgrade']],
    ['od 100000 do 130000', ['land']],
    ['over 0.5m', ['villa']],
  ])('reads money: %s', (typed, ids) => {
    expect(find(typed)).toEqual(ids);
  });

  it.each([
    ['86 m2', ['flat']],
    ['86m²', ['flat']],
    ['500 m2', ['villa']],
    ['1.200 m2', ['land']],
    ['over 90 m2', ['villa', 'land', 'belgrade']],
    ['80-100 m2', ['flat', 'belgrade']],
    ['under 50 sqm', ['rental']],
    // Nothing has exactly 95: the closest will do.
    ['95 m2', ['flat', 'belgrade']],
  ])('reads sizes: %s', (typed, ids) => {
    expect(find(typed)).toEqual(ids);
  });

  it.each([
    ['2 спаваће собе', ['flat']],
    ['2 spavaća soba', ['flat']],
    ['sprat 3', ['flat']],
    ['базен', ['villa']],
    ['Земљиште', ['land']],
    ['Србија', ['belgrade']],
  ])("answers in the visitor's language: %s", (typed, ids) => {
    expect(find(typed, SERBIAN)).toEqual(ids);
  });

  it('narrows on every word, and takes quotes and leaving out', () => {
    expect(find('villa tirana')).toEqual([]);
    expect(find('apartment tirana under 100k furnished')).toEqual(['flat']);
    expect(find('"porto lalzi"')).toEqual(['villa']);
    expect(find('"lalzi porto"')).toEqual([]);
    expect(find('tirana -land')).toEqual(['flat', 'rental']);
  });

  it('looks in the descriptions, and past typing mistakes, only when nothing else fits', () => {
    expect(find('liqeni')).toEqual(['land']);
    expect(find('artificial')).toEqual(['flat']);
    expect(find('apartmnt belgrde')).toEqual(['belgrade']);
    expect(find('zzzzzz')).toEqual([]);
  });

  it('survives half-filled listings and anything typed', () => {
    const broken = [{ id: 'x' } as Property, property({ id: 'y', title: undefined, amenities: undefined as unknown as string[] })];
    expect(find('tirana', ENGLISH, broken)).toEqual(['y']);
    for (const typed of ['(((', '-', '+', '" "', '<script>alert(1)</script>', 'x'.repeat(5000), '9'.repeat(40), '1+', '-- 3 -']) {
      expect(() => find(typed)).not.toThrow();
    }
  });
});
