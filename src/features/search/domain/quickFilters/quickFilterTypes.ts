import type { Filters } from '@/src/shared/types';
import { PROPERTY_TYPES } from '@/src/shared/types/property.types';

type PropertyTypeFilter = Filters['propertyType'];

/** Homes for sale: every type but luxury villas, which have a page of their own. */
export const SALE_QUICK_TYPES: readonly PropertyTypeFilter[] = PROPERTY_TYPES.filter(
  (type) => type !== 'luxury-villa',
) as PropertyTypeFilter[];

/** The types the rentals list offers (see RentalFilters). */
export const RENTAL_QUICK_TYPES: readonly PropertyTypeFilter[] = ['apartment', 'house', 'villa', 'other'];
