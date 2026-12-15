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

export type RentalSwitchKey =
  | 'petsAllowed' | 'hasBalcony' | 'hasTerrace' | 'hasBasement' | 'hasAirConditioning' | 'hasElevator';

/** Yes/any switches: ticked sets `true`, unticked sets `null`. The compact panel uses a
 *  shorter air-conditioning label. `defaultValue` is the English text for a missing key. */
export const RENTAL_SWITCHES: {
  key: RentalSwitchKey; labelKey: string; compactLabelKey: string; defaultValue: string; icon: SoftIconName;
}[] = [
  { key: 'petsAllowed',        labelKey: 'rental:filters.petsAllowed',     compactLabelKey: 'rental:filters.petsAllowed', defaultValue: 'Pets Allowed',     icon: 'paw' },
  { key: 'hasBalcony',         labelKey: 'rental:filters.hasBalcony',      compactLabelKey: 'rental:filters.hasBalcony',  defaultValue: 'Balcony',          icon: 'balcony' },
  { key: 'hasTerrace',         labelKey: 'rental:filters.hasTerrace',      compactLabelKey: 'rental:filters.hasTerrace',  defaultValue: 'Terrace',          icon: 'sun' },
  { key: 'hasBasement',        labelKey: 'rental:filters.hasBasement',     compactLabelKey: 'rental:filters.hasBasement', defaultValue: 'Basement',         icon: 'cube' },
  { key: 'hasAirConditioning', labelKey: 'rental:filters.airConditioning', compactLabelKey: 'rental:filters.acShort',     defaultValue: 'Air Conditioning', icon: 'snowflake' },
  { key: 'hasElevator',        labelKey: 'rental:filters.hasElevator',     compactLabelKey: 'rental:filters.hasElevator', defaultValue: 'Elevator',         icon: 'elevator' },
];

/** A number input or select value: empty is no limit (null). */
export const numberOrNull = (raw: string): number | null => (raw ? Number(raw) : null);
