import { describe, expect, it } from 'vitest';
import { initialFilters } from '@/src/shared/types/models';
import {
  activeBasicFilterCount, digitsToNumber, formatAmount, SORT_OPTIONS, RELEVANCE_OPTION, ENERGY_OPTIONS, ORIENTATION_OPTIONS,
} from '../domain/filterOptions';

describe('filterOptions', () => {
  it('reads the digits of a typed amount', () => {
    expect(digitsToNumber('€120.000')).toBe(120000);
    expect(digitsToNumber('1 500 m²')).toBe(1500);
    expect(digitsToNumber('')).toBeNull();
    expect(digitsToNumber('abc')).toBeNull();
  });

  it('shows an amount with German grouping, and nothing for none or zero', () => {
    expect(formatAmount(120000)).toBe('120.000');
    expect(formatAmount(0)).toBe('');
    expect(formatAmount(null)).toBe('');
    expect(formatAmount(undefined)).toBe('');
  });

  it('counts the basic filters that are set', () => {
    expect(activeBasicFilterCount(initialFilters)).toBe(0);
    expect(activeBasicFilterCount({ ...initialFilters, query: 'Tirana', minPrice: 1000, hasDiscount: true })).toBe(3);
    expect(activeBasicFilterCount({ ...initialFilters, hasDiscount: false })).toBe(0);
    expect(activeBasicFilterCount({ ...initialFilters, saleStatus: 'closed' })).toBe(1);
    expect(activeBasicFilterCount({ ...initialFilters, saleStatus: 'available' })).toBe(0);
  });

  it('keeps the option tables in their shown order', () => {
    expect(SORT_OPTIONS.map(o => o.value)).toEqual([
      'newest', 'oldest', 'price_asc', 'price_desc', 'beds_desc', 'baths_desc', 'sqft_desc', 'sqft_asc',
      'year_built_desc', 'featured', 'price_reduced', 'events_soonest',
    ]);
    expect(RELEVANCE_OPTION.value).toBe('relevance');
    expect(ENERGY_OPTIONS.map(o => o.value)).toEqual(['any', 'A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G']);
    expect(ORIENTATION_OPTIONS).toHaveLength(9);
    expect(ORIENTATION_OPTIONS[2]).toEqual({ value: 'northEast', label: 'search:orientationOptions.northEast', fallback: 'North-east' });
  });
});
