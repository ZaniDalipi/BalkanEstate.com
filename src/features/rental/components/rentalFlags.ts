import type { Filters } from '@/types';
import type { SoftIconName } from '@/src/shared/illustrations';

export type RentalFlagKey =
  | 'petsAllowed' | 'hasBalcony' | 'hasTerrace' | 'hasBasement' | 'hasAirConditioning' | 'hasElevator';

export interface RentalFlag {
  key: RentalFlagKey & keyof Filters;
  labelKey: string;
  /** A shorter label for the compact bar, when the full one is long. */
  shortKey?: string;
  defaultValue: string;
  icon: SoftIconName;
}

/** The yes-only checkboxes of the rentals filter, in the order they are shown. */
export const RENTAL_FLAGS: readonly RentalFlag[] = [
  { key: 'petsAllowed', labelKey: 'rental:filters.petsAllowed', defaultValue: 'Pets Allowed', icon: 'paw' },
  { key: 'hasBalcony', labelKey: 'rental:filters.hasBalcony', defaultValue: 'Balcony', icon: 'balcony' },
  { key: 'hasTerrace', labelKey: 'rental:filters.hasTerrace', defaultValue: 'Terrace', icon: 'sun' },
  { key: 'hasBasement', labelKey: 'rental:filters.hasBasement', defaultValue: 'Basement', icon: 'cube' },
  { key: 'hasAirConditioning', labelKey: 'rental:filters.airConditioning', shortKey: 'rental:filters.acShort', defaultValue: 'Air Conditioning', icon: 'snowflake' },
  { key: 'hasElevator', labelKey: 'rental:filters.hasElevator', defaultValue: 'Elevator', icon: 'elevator' },
];
