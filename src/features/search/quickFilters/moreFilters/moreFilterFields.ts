import type { Filters } from '@/types';

/** A yes/no filter in the More filters panel, with its label in `search:`. */
export interface ToggleField {
  key: 'hasBalcony' | 'hasGarden' | 'hasElevator' | 'hasPool' | 'hasAirConditioning' | 'hasSecurity' | 'petsAllowed' | 'has360Tour' | 'hasDiscount';
  labelKey: string;
  fallback: string;
}

/** Amenities, most asked-for first; the first few show before "Show more". */
export const AMENITY_FIELDS: readonly ToggleField[] = [
  { key: 'hasBalcony', labelKey: 'amenities.balcony', fallback: 'Balcony/Terrace' },
  { key: 'hasGarden', labelKey: 'amenities.garden', fallback: 'Garden/Yard' },
  { key: 'hasPool', labelKey: 'amenities.pool', fallback: 'Swimming Pool' },
  { key: 'hasAirConditioning', labelKey: 'amenities.airConditioning', fallback: 'Air Conditioning' },
  { key: 'hasElevator', labelKey: 'amenities.elevator', fallback: 'Elevator' },
  { key: 'hasSecurity', labelKey: 'amenities.security', fallback: 'Security System' },
  { key: 'petsAllowed', labelKey: 'amenities.petsAllowed', fallback: 'Pets Allowed' },
];

/** How many amenities show before "Show more". */
export const AMENITIES_SHOWN = 4;

export const PRICE_REDUCED_FIELD: ToggleField = { key: 'hasDiscount', labelKey: 'amenities.hasDiscount', fallback: 'Price Reduced' };
export const TOUR_360_FIELD: ToggleField = { key: 'has360Tour', labelKey: 'amenities.has360Tour', fallback: '360° Virtual Tour' };

/** The "Listed within" choices, in days, with their labels in `search:filters`. */
export const LISTED_WITHIN: readonly { days: number; labelKey: string; fallback: string }[] = [
  { days: 1, labelKey: 'filters.last24h', fallback: 'Last 24 hours' },
  { days: 3, labelKey: 'filters.last3Days', fallback: 'Last 3 days' },
  { days: 7, labelKey: 'filters.last7Days', fallback: 'Last 7 days' },
  { days: 30, labelKey: 'filters.last30Days', fallback: 'Last 30 days' },
];

/** How many of the panel's filters are set: the number its chip shows. A range counts once. */
export function countMoreFilters(filters: Filters): number {
  const toggles = [...AMENITY_FIELDS, PRICE_REDUCED_FIELD, TOUR_360_FIELD].filter((field) => filters[field.key] === true).length;
  return toggles
    + (filters.sellerType !== 'any' ? 1 : 0)
    + (filters.maxDaysListed != null ? 1 : 0)
    + (filters.minSqft != null || filters.maxSqft != null ? 1 : 0)
    + (filters.minYearBuilt != null || filters.maxYearBuilt != null ? 1 : 0);
}
