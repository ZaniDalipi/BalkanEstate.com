import { describe, it, expect } from 'vitest';
import { initialFilters } from '@/src/shared/types';
import {
  MAX_DESTINATION_LENGTH, initialVillaFilters, lowestCollectionPrice, lowestListedPrice, villaActiveFilterCount, isVillaFormSearchActive, readVillaDeepLink, villaListLocks, villaMarket, villaSaveFilters,
} from '../domain/villaSearch';

describe('readVillaDeepLink', () => {
  it('reads a destination and a position in range', () => {
    expect(readVillaDeepLink('?destination=%20Budva%20&lat=42.28&lng=18.84&zoom=12'))
      .toEqual({ destination: 'Budva', focus: { center: [42.28, 18.84], zoom: 12 } });
  });

  it('caps the destination and drops a position out of range as a whole', () => {
    const long = 'x'.repeat(200);
    const link = readVillaDeepLink(`?destination=${long}&lat=95&lng=18&zoom=12`);
    expect(link.destination).toHaveLength(MAX_DESTINATION_LENGTH);
    expect(link.focus).toBeNull();
    expect(readVillaDeepLink('?lat=42&lng=18&zoom=25').focus).toBeNull();
    expect(readVillaDeepLink('').focus).toBeNull();
  });
});

describe('villa filters', () => {
  it('starts on luxury villas for rent, with a linked destination in the box', () => {
    expect(initialVillaFilters('Kotor')).toEqual({ ...initialFilters, listingType: 'rent', propertyType: 'luxury-villa', query: 'Kotor' });
    expect(initialVillaFilters('').query).toBe(initialFilters.query);
  });

  it('locks the list to villas in the market picked', () => {
    expect(villaMarket('any')).toBe('any');
    expect(villaListLocks('sale')).toEqual({ propertyType: 'luxury-villa', listingType: 'sale' });
  });

  it('does not count the locked type as a search worth saving', () => {
    expect(isVillaFormSearchActive({ ...initialFilters, propertyType: 'luxury-villa' })).toBe(false);
    expect(isVillaFormSearchActive({ ...initialFilters, beds: 3 })).toBe(true);
  });

  it('saves the market being browsed, with the plain filters for an area', () => {
    const filters = { ...initialFilters, query: 'Budva', beds: 3 };
    expect(villaSaveFilters(filters, 'sale', false)).toEqual({ ...filters, propertyType: 'luxury-villa', listingType: 'sale' });
    expect(villaSaveFilters(filters, 'any', true)).toEqual({ ...initialFilters, propertyType: 'luxury-villa', listingType: 'any' });
  });
});

describe('villa counts and prices', () => {
  it('counts each set filter, the market, a non-default status and each amenity', () => {
    const base = initialVillaFilters('');
    expect(villaActiveFilterCount(base, 'any')).toBe(0);
    expect(villaActiveFilterCount({ ...base, query: 'Budva', beds: 3, saleStatus: 'all', amenities: ['pool', 'sea_view'] }, 'sale')).toBe(6);
    expect(villaActiveFilterCount({ ...base, hasPool: true } as typeof base, 'any')).toBe(1);
  });

  it('reads the lowest price of the list and of the collection', () => {
    const villas = [{ price: 900 }, { price: 0 }, { price: 450 }] as Parameters<typeof lowestListedPrice>[0];
    expect(lowestListedPrice(villas)).toBe(450);
    expect(lowestListedPrice([])).toBeNull();
    expect(lowestCollectionPrice(villas)).toBe(450);
    expect(lowestCollectionPrice([{ price: 0 }] as Parameters<typeof lowestCollectionPrice>[0])).toBeNull();
  });
});
