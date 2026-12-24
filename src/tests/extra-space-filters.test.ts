import { describe, it, expect } from 'vitest';
import type { Property } from '@/src/shared/types/models';
import { initialFilters } from '@/src/shared/types/models';
import { filterProperties } from '@/src/shared/property/propertyUtils';

const property = (id: string, overrides: Partial<Property> = {}): Property => ({
  id,
  sellerId: 's1',
  listingType: 'sale',
  status: 'active',
  price: 200_000,
  address: 'Jadranski Put 12',
  city: 'Budva',
  country: 'Montenegro',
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
  lat: 42.28,
  lng: 18.84,
  seller: { name: 'Seller', type: 'agent' } as Property['seller'],
  propertyType: 'apartment',
  ...overrides,
});

const plain = property('plain');
const withTerrace = property('terrace', { terraces: 1, terraceArea: 12 });
const withBasement = property('basement', { basementRooms: 1 });
const countedBalcony = property('balcony-count', { balconies: 2 });
const flaggedBalcony = property('balcony-flag', { hasBalcony: true });
const all = [plain, withTerrace, withBasement, countedBalcony, flaggedBalcony];
const ids = (list: Property[]) => list.map((p) => p.id);

describe('extra-space filters', () => {
  it('keeps only listings with a terrace', () => {
    expect(ids(filterProperties(all, { ...initialFilters, hasTerrace: true }))).toEqual(['terrace']);
  });

  it('keeps only listings with a basement', () => {
    expect(ids(filterProperties(all, { ...initialFilters, hasBasement: true }))).toEqual(['basement']);
  });

  it('counts a balcony recorded as a number as well as one recorded as yes', () => {
    expect(ids(filterProperties(all, { ...initialFilters, hasBalcony: true }))).toEqual(['balcony-count', 'balcony-flag']);
  });

  it('ignores the new filters in searches saved before they existed', () => {
    const saved = { ...initialFilters } as Record<string, unknown>;
    delete saved.hasTerrace;
    delete saved.hasBasement;
    expect(filterProperties(all, saved as unknown as typeof initialFilters)).toHaveLength(all.length);
  });
});
