import { describe, expect, it } from 'vitest';
import type { Filters } from '@/src/shared/types';
import { initialFilters } from '@/src/shared/types';
// The villa page's old starting filters, kept as the fixture.
const initialVillaFilters = (_: string): Filters => ({ ...initialFilters, listingType: 'rent', propertyType: 'luxury-villa' });
import { hasActiveVillaFilters, parseVillaPrice, toggleAmenityTag, villaPriceInvalid } from '../domain/villaFilterOptions';

const base = (over: Partial<Filters> = {}) => ({ ...initialVillaFilters(''), ...over }) as Filters;

describe('villaFilterOptions domain', () => {
  it('cleans prices', () => {
    expect(parseVillaPrice(' ')).toBeNull();
    expect(parseVillaPrice('abc')).toBeNull();
    expect(parseVillaPrice('-1')).toBeNull();
    expect(parseVillaPrice('99.9')).toBe(99);
    expect(parseVillaPrice('0')).toBe(0);
  });

  it('toggles amenity tags without changing the input', () => {
    const list = ['sauna'];
    expect(toggleAmenityTag(list, 'panoramic')).toEqual(['sauna', 'panoramic']);
    expect(toggleAmenityTag(list, 'sauna')).toEqual([]);
    expect(list).toEqual(['sauna']);
  });

  it('flags only a minimum above the maximum', () => {
    expect(villaPriceInvalid({ minPrice: 5, maxPrice: 1 })).toBe(true);
    expect(villaPriceInvalid({ minPrice: 1, maxPrice: 1 })).toBe(false);
    expect(villaPriceInvalid({ minPrice: 5, maxPrice: null })).toBe(false);
  });

  it('knows when a filter is in use', () => {
    expect(hasActiveVillaFilters(base())).toBe(false);
    expect(hasActiveVillaFilters(base({ query: '   ' }))).toBe(false);
    expect(hasActiveVillaFilters(base({ hasGarden: true }))).toBe(true);
    expect(hasActiveVillaFilters(base({ amenities: ['sauna'] }))).toBe(true);
    expect(hasActiveVillaFilters(base({ minPrice: 0 }))).toBe(true);
  });
});
