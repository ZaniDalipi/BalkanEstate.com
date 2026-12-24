import { describe, it, expect } from 'vitest';
import type { Property, Filters, AiSearchQuery } from '@/src/shared/types/models';
import { initialFilters } from '@/src/shared/types/models';
import { filterProperties } from '@/src/shared/property/propertyUtils';
import { featureMatchRequest } from '@/src/shared/property/featureMatchRequest';
import { parseSearchQuery } from '@/shared/search';
import { applyQueryToFilters } from '@/src/features/search/domain/queryToFilters';
import { aiQueryToFilters } from '@/src/features/search/domain/aiQueryToFilters';
import {
  listingHasBalcony,
  listingHasTerrace,
  listingHasBasement,
  spaceFilterMatches,
} from '@/src/shared/property/extraSpaceMatch';

const property = (id: string, overrides: Partial<Property> = {}): Property => ({
  id,
  sellerId: 's1',
  listingType: 'sale',
  status: 'active',
  price: 200_000,
  address: 'Rruga 1',
  city: 'Tirana',
  country: 'Albania',
  beds: 2,
  baths: 1,
  livingRooms: 1,
  sqft: 80,
  yearBuilt: 2015,
  parking: 0,
  description: '',
  specialFeatures: [],
  materials: [],
  amenities: [],
  imageUrl: '',
  lat: 41.33,
  lng: 19.82,
  seller: { name: 'Seller', type: 'agent' } as Property['seller'],
  propertyType: 'apartment',
  ...overrides,
});

/** A listing saved before balconies, terraces and basements were counted. */
const oldListing = property('old');
const balconyCounted = property('balcony-counted', { balconies: 2 });
const balconyTicked = property('balcony-ticked', { hasBalcony: true });
const withTerrace = property('terrace', { terraces: 1, terraceArea: 20 });
const withBasement = property('basement', { basementRooms: 2, basementArea: 15 });
const garage = property('garage', { propertyType: 'parking', beds: 0, baths: 0, livingRooms: 0, parking: 0 });
const shop = property('shop', { propertyType: 'commercial', beds: 0, terraces: 1 });

const all = [oldListing, balconyCounted, balconyTicked, withTerrace, withBasement, garage, shop];
const ids = (filters: Partial<Filters>) =>
  filterProperties(all, { ...initialFilters, ...filters } as Filters).map((p) => p.id);

describe('what a listing has', () => {
  it('reads a balcony from the box or the count', () => {
    expect(listingHasBalcony(balconyCounted)).toBe(true);
    expect(listingHasBalcony(balconyTicked)).toBe(true);
    expect(listingHasBalcony(oldListing)).toBe(false);
  });

  it('reads terraces and basements from their counts, and an old listing as having none', () => {
    expect(listingHasTerrace(withTerrace)).toBe(true);
    expect(listingHasBasement(withBasement)).toBe(true);
    expect(listingHasTerrace(oldListing)).toBe(false);
    expect(listingHasBasement({ basementRooms: 0 })).toBe(false);
  });

  it('treats a filter that is null or missing (an old saved search) as "any"', () => {
    expect(spaceFilterMatches(null, 'terrace', oldListing)).toBe(true);
    expect(spaceFilterMatches(undefined, 'basement', oldListing)).toBe(true);
    expect(spaceFilterMatches(false, 'terrace', oldListing)).toBe(true);
    expect(spaceFilterMatches(false, 'terrace', withTerrace)).toBe(false);
  });
});

describe('filtering the list', () => {
  it('finds balconies counted but never ticked', () => {
    expect(ids({ hasBalcony: true })).toEqual(['balcony-counted', 'balcony-ticked']);
  });

  it('finds terraces, on homes and premises alike', () => {
    expect(ids({ hasTerrace: true, propertyType: 'any' })).toEqual(['terrace', 'shop']);
  });

  it('finds basements', () => {
    expect(ids({ hasBasement: true })).toEqual(['basement']);
  });

  it('leaves out listings with a terrace when "no" is chosen', () => {
    expect(ids({ hasTerrace: false })).not.toContain('terrace');
  });

  it('lists garages and premises under their own type', () => {
    expect(ids({ propertyType: 'parking' })).toEqual(['garage']);
    expect(ids({ propertyType: 'commercial' })).toEqual(['shop']);
  });

  it('still lists everything with a search saved before the new filters existed', () => {
    const { hasTerrace: _t, hasBasement: _b, ...older } = initialFilters;
    expect(filterProperties(all, older as Filters)).toHaveLength(all.length);
  });

  it('trusts the server reading the text once it has answered', () => {
    const featureMatches = new Set(['old']);
    const found = filterProperties(all, { ...initialFilters, hasTerrace: true }, { featureMatches });
    expect(found.map((p) => p.id)).toEqual(['old']);
  });
});

describe('asking the server to read the text', () => {
  it('asks for terraces and basements', () => {
    expect(featureMatchRequest({ ...initialFilters, hasTerrace: true, hasBasement: true })?.flags)
      .toEqual(['hasTerrace', 'hasBasement']);
  });
});

describe('typing a search', () => {
  it('reads terrace and basement words in several languages', () => {
    expect(parseSearchQuery('apartment with terrace in Tirana').intent).toMatchObject({ propertyType: 'apartment', hasTerrace: true });
    expect(parseSearchQuery('stan sa terasom i podrumom').intent).toMatchObject({ hasBasement: true });
    expect(parseSearchQuery('banesa me tarracë').intent).toMatchObject({ hasTerrace: true });
    expect(parseSearchQuery('kuca sa podrumom').intent).toMatchObject({ propertyType: 'house', hasBasement: true });
  });

  it('no longer takes a terrace for a balcony', () => {
    expect(parseSearchQuery('flat with terrace').intent.hasBalcony).toBeUndefined();
    expect(parseSearchQuery('flat with balcony').intent.hasBalcony).toBe(true);
  });

  it('reads a garage at the start of the sentence as the thing wanted', () => {
    const parsed = parseSearchQuery('garage in Tirana');
    expect(parsed.intent.propertyType).toBe('parking');
    expect(parsed.intent.hasParking).toBeUndefined();
    expect(parsed.text).toBe('in Tirana');
    expect(parseSearchQuery('parking space for sale').intent.propertyType).toBe('parking');
    expect(parseSearchQuery('garaža Zagreb').intent.propertyType).toBe('parking');
  });

  it('reads parking after a home as a feature of the home', () => {
    expect(parseSearchQuery('apartment with parking').intent).toMatchObject({ propertyType: 'apartment', hasParking: true });
    expect(parseSearchQuery('stan sa garazom').intent).toMatchObject({ propertyType: 'apartment' });
  });

  it('reads premises only when no home is named', () => {
    expect(parseSearchQuery('office in Skopje').intent.propertyType).toBe('commercial');
    expect(parseSearchQuery('poslovni prostor Sarajevo').intent.propertyType).toBe('commercial');
    expect(parseSearchQuery('dyqan me qira').intent.propertyType).toBe('commercial');
    expect(parseSearchQuery('house with an office').intent.propertyType).toBe('house');
  });

  it('moves the filter panel', () => {
    const { filters } = applyQueryToFilters(initialFilters, 'house with terrace and basement');
    expect(filters).toMatchObject({ propertyType: 'house', hasTerrace: true, hasBasement: true });
    const garageSearch = applyQueryToFilters(initialFilters, 'garage Durres').filters;
    expect(garageSearch).toMatchObject({ propertyType: 'parking', minParking: null });
  });
});

describe('the AI assistant', () => {
  it('sets terraces and basements on their own filters', () => {
    const filters = aiQueryToFilters({ hasTerrace: true, hasBasement: true } as AiSearchQuery);
    expect(filters).toMatchObject({ hasTerrace: true, hasBasement: true });
  });

  it('moves terrace and cellar amenity words onto their filters', () => {
    const filters = aiQueryToFilters({ amenities: ['terrace', 'cellar'] } as AiSearchQuery);
    expect(filters).toMatchObject({ hasTerrace: true, hasBasement: true, hasBalcony: null });
  });
});
