import { describe, it, expect } from 'vitest';
import { initialFilters } from '@/types';
import { countMoreFilters } from './moreFilterFields';
import { SALE_QUICK_TYPES } from '../quickFilterTypes';

describe('countMoreFilters', () => {
  it('is zero for untouched filters', () => {
    expect(countMoreFilters(initialFilters)).toBe(0);
  });

  it('counts each set filter once, and a range once however many ends are set', () => {
    expect(countMoreFilters({
      ...initialFilters, hasPool: true, sellerType: 'private', minSqft: 50, maxSqft: 120, maxDaysListed: 7, minYearBuilt: 2000,
    })).toBe(5);
  });

  it('ignores filters the quick chips own', () => {
    expect(countMoreFilters({ ...initialFilters, minPrice: 1, beds: 2, propertyType: 'house' })).toBe(0);
  });
});

describe('SALE_QUICK_TYPES', () => {
  it('leaves out luxury villas, which have their own page', () => {
    expect(SALE_QUICK_TYPES).not.toContain('luxury-villa');
    expect(SALE_QUICK_TYPES).toContain('apartment');
  });
});
