import { initialFilters, type Filters } from '@/src/shared/types';
import { rentalFiltersFromUrl } from './rentalUrlFilters';

/**
 * The rentals page shows homes that are let alongside those still available,
 * as it always has; the status filter narrows to one or the other.
 */
export const RENTAL_DEFAULTS: Filters = { ...initialFilters, listingType: 'rent', saleStatus: 'all' };

/** The filters the page starts from: an AI search handed over, else the defaults with the URL's place, country and type. */
export const initialRentalFilters = (fromAi: Filters | null, search: string): Filters => {
  if (fromAi) return fromAi;
  return { ...RENTAL_DEFAULTS, ...rentalFiltersFromUrl(search) };
};

/** The form holds a search worth saving (the rentals page counts the property type too). */
export const isRentalFormSearchActive = (f: Filters): boolean =>
  f.query.trim() !== '' || f.minPrice !== null || f.maxPrice !== null || f.beds !== null || f.baths !== null || f.propertyType !== 'any';

/**
 * What a saved rental search keeps: the form (or, for "save this area", the
 * plain filters) always as rentals; the map view alone keeps the plain filters.
 */
export const rentalSaveFilters = (filters: Filters, isAreaOnly: boolean): { search: Filters; view: Filters } => ({
  search: { ...(isAreaOnly ? initialFilters : filters), listingType: 'rent' },
  view: { ...initialFilters, listingType: 'rent' },
});
