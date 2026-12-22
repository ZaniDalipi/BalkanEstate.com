import { initialFilters, type Filters } from '@/src/shared/types/property.types';

/** Rent shows homes that are let beside those still available; a filter narrows to one or the other. */
export const RENT_DEFAULTS: Filters = { ...initialFilters, listingType: 'rent', saleStatus: 'all' };

/** Luxury villas, to rent and for sale until one is chosen. */
export const VILLA_DEFAULTS: Filters = { ...initialFilters, listingType: 'any', propertyType: 'luxury-villa' };
