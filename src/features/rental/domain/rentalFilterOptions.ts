/**
 * The rental filter controls' options: property types, furnishing, sort orders, bed and bath
 * counts, and the yes/any switches. Pure.
 */
import type { Filters } from '@/src/shared/types';
import type { SoftIconName } from '@/src/shared/illustrations/types';

export const RENTAL_PROPERTY_TYPES = ['apartment', 'house', 'villa', 'other'] as const;
export const RENTAL_FURNISHING = ['furnished', 'semi-furnished', 'unfurnished'] as const;
export const RENTAL_SORTS: { value: Filters['sortBy']; labelKey: string }[] = [
  { value: 'newest',     labelKey: 'rental:filters.newest' },
  { value: 'price-low',  labelKey: 'rental:filters.priceLow' },
  { value: 'price-high', labelKey: 'rental:filters.priceHigh' },
  { value: 'sqft-high',  labelKey: 'rental:filters.sqftHigh' },
];
export const RENTAL_BED_COUNTS = [1, 2, 3, 4, 5];
export const RENTAL_BATH_COUNTS = [1, 2, 3, 4];

export type RentalSwitchKey = 'petsAllowed' | 'hasBalcony' | 'hasAirConditioning' | 'hasElevator';

/** Yes/any switches: ticked sets `true`, unticked sets `null`. The compact panel uses a
 *  shorter air-conditioning label. */
export const RENTAL_SWITCHES: { key: RentalSwitchKey; labelKey: string; compactLabelKey: string; icon: SoftIconName }[] = [
  { key: 'petsAllowed',        labelKey: 'rental:filters.petsAllowed',     compactLabelKey: 'rental:filters.petsAllowed', icon: 'paw' },
  { key: 'hasBalcony',         labelKey: 'rental:filters.hasBalcony',      compactLabelKey: 'rental:filters.hasBalcony',  icon: 'balcony' },
  { key: 'hasAirConditioning', labelKey: 'rental:filters.airConditioning', compactLabelKey: 'rental:filters.acShort',     icon: 'snowflake' },
  { key: 'hasElevator',        labelKey: 'rental:filters.hasElevator',     compactLabelKey: 'rental:filters.hasElevator', icon: 'elevator' },
];

/** A number input or select value: empty is no limit (null). */
export const numberOrNull = (raw: string): number | null => (raw ? Number(raw) : null);
