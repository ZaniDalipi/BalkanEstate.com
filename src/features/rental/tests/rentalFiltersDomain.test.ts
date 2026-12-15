import { describe, it, expect } from 'vitest';
import { initialFilters } from '@/src/shared/types';
import { RENTAL_DEFAULTS, initialRentalFilters, isRentalFormSearchActive, rentalSaveFilters } from '../domain/rentalFilters';

describe('rental filters', () => {
  it('starts from an AI hand-over, else the defaults with ?q= in the box', () => {
    const fromAi = { ...RENTAL_DEFAULTS, beds: 2 };
    expect(initialRentalFilters(fromAi, '?q=Tirana')).toBe(fromAi);
    expect(initialRentalFilters(null, '?q=%20Tirana%20')).toEqual({ ...RENTAL_DEFAULTS, query: 'Tirana' });
    expect(initialRentalFilters(null, '')).toEqual(RENTAL_DEFAULTS);
  });

  it('shows let homes alongside available ones by default', () => {
    expect(RENTAL_DEFAULTS).toMatchObject({ listingType: 'rent', saleStatus: 'all' });
  });

  it('counts the property type as a search worth saving', () => {
    expect(isRentalFormSearchActive(RENTAL_DEFAULTS)).toBe(false);
    expect(isRentalFormSearchActive({ ...RENTAL_DEFAULTS, propertyType: 'house' })).toBe(true);
  });

  it('saves as rentals, and the map view with the plain filters', () => {
    const filters = { ...RENTAL_DEFAULTS, query: 'Durres' };
    expect(rentalSaveFilters(filters, false)).toEqual({ search: filters, view: { ...initialFilters, listingType: 'rent' } });
    expect(rentalSaveFilters(filters, true).search).toEqual({ ...initialFilters, listingType: 'rent' });
  });
});
