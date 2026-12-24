import type { Filters } from '@/src/shared/types/models';
import type { SoftIconName } from '@/src/shared/illustrations';

/** A yes/no filter, with its label in `search:`. */
export interface ToggleField {
  key:
    | 'hasBalcony' | 'hasTerrace' | 'hasBasement' | 'hasGarden' | 'hasElevator' | 'hasPool'
    | 'hasAirConditioning' | 'hasSecurity' | 'petsAllowed' | 'has360Tour' | 'hasDiscount' | 'hasPriceIncrease';
  labelKey: string;
  fallback: string;
  /** Shown on the amenity tiles. */
  icon?: SoftIconName;
}

/** Amenity tiles, most asked-for first; the first row shows before "Show more". */
export const AMENITY_FIELDS: readonly ToggleField[] = [
  { key: 'hasAirConditioning', labelKey: 'amenities.airConditioning', fallback: 'Air Conditioning', icon: 'snowflake' },
  { key: 'hasPool', labelKey: 'amenities.pool', fallback: 'Swimming Pool', icon: 'pool' },
  { key: 'hasGarden', labelKey: 'amenities.garden', fallback: 'Garden/Yard', icon: 'tree' },
  { key: 'hasBalcony', labelKey: 'mapQuickFilters.balcony', fallback: 'Balcony', icon: 'balcony' },
  { key: 'hasTerrace', labelKey: 'mapQuickFilters.terrace', fallback: 'Terrace', icon: 'sun' },
  { key: 'hasBasement', labelKey: 'mapQuickFilters.basement', fallback: 'Basement', icon: 'cube' },
  { key: 'hasElevator', labelKey: 'amenities.elevator', fallback: 'Elevator', icon: 'elevator' },
  { key: 'hasSecurity', labelKey: 'amenities.security', fallback: 'Security System', icon: 'shield' },
  { key: 'petsAllowed', labelKey: 'amenities.petsAllowed', fallback: 'Pets Allowed', icon: 'paw' },
];

/** How many amenity tiles show before "Show more" (two rows of three). */
export const AMENITIES_SHOWN = 6;

export const PRICE_REDUCED_FIELD: ToggleField = { key: 'hasDiscount', labelKey: 'amenities.hasDiscount', fallback: 'Price Reduced' };
export const PRICE_INCREASED_FIELD: ToggleField = { key: 'hasPriceIncrease', labelKey: 'filters.priceIncreased', fallback: 'Price Increased' };
export const TOUR_360_FIELD: ToggleField = { key: 'has360Tour', labelKey: 'amenities.has360Tour', fallback: '360° Virtual Tour' };

/** A choice in a select or a tile row: its value and its label in `search:`. */
export interface Choice<V extends string | number> {
  value: V;
  labelKey: string;
  fallback: string;
  icon?: SoftIconName;
}

/** The "Listed within" choices, in days. */
export const LISTED_WITHIN: readonly Choice<number>[] = [
  { value: 1, labelKey: 'filters.last24h', fallback: 'Last 24 hours' },
  { value: 3, labelKey: 'filters.last3Days', fallback: 'Last 3 days' },
  { value: 7, labelKey: 'filters.last7Days', fallback: 'Last 7 days' },
  { value: 30, labelKey: 'filters.last30Days', fallback: 'Last 30 days' },
];

/** View tiles: one view at a time, as the list's own filter. */
export const VIEW_CHOICES: readonly Choice<Exclude<Filters['viewType'], 'any'>>[] = [
  { value: 'sea', labelKey: 'viewOptions.sea', fallback: 'Sea View', icon: 'sea' },
  { value: 'mountain', labelKey: 'viewOptions.mountain', fallback: 'Mountain View', icon: 'mountain' },
  { value: 'city', labelKey: 'viewOptions.city', fallback: 'City View', icon: 'city' },
  { value: 'park', labelKey: 'viewOptions.park', fallback: 'Park View', icon: 'leaf' },
  { value: 'garden', labelKey: 'viewOptions.garden', fallback: 'Garden View', icon: 'flower' },
  { value: 'street', labelKey: 'viewOptions.street', fallback: 'Street View', icon: 'houses' },
];

/** The distance choices for every "within" filter, in km. */
export const DISTANCE_KM = [0.5, 1, 2, 5, 10] as const;

/** Distances the panel offers: the filter and its label in `search:distance`. */
export const DISTANCE_FIELDS = [
  { key: 'maxDistanceToSea', labelKey: 'distance.toSea', fallback: 'To Sea/Beach' },
  { key: 'maxDistanceToCenter', labelKey: 'distance.toCenter', fallback: 'To City Center' },
  { key: 'maxDistanceToSchool', labelKey: 'distance.toSchool', fallback: 'To School' },
  { key: 'maxDistanceToHospital', labelKey: 'distance.toHospital', fallback: 'To Hospital' },
] as const;

/** Minimum parking spots. */
export const PARKING_CHOICES = [1, 2, 3, 4] as const;

/** How many of the panel's filters are set: the number its chip shows. A range counts once. */
export function countMoreFilters(filters: Filters): number {
  const toggles = [...AMENITY_FIELDS, PRICE_REDUCED_FIELD, PRICE_INCREASED_FIELD, TOUR_360_FIELD]
    .filter((field) => filters[field.key] === true).length;
  const chosen = (value: unknown) => (value != null && value !== 'any' ? 1 : 0);
  const range = (min: unknown, max: unknown) => (min != null || max != null ? 1 : 0);
  return toggles
    + chosen(filters.sellerType) + chosen(filters.maxDaysListed) + chosen(filters.minParking)
    + chosen(filters.viewType) + chosen(filters.constructionStatus) + chosen(filters.condition)
    + chosen(filters.furnishing) + chosen(filters.heatingType) + chosen(filters.energyRating) + chosen(filters.orientation)
    + DISTANCE_FIELDS.reduce((n, field) => n + chosen(filters[field.key]), 0)
    + range(filters.minSqft, filters.maxSqft) + range(filters.minYearBuilt, filters.maxYearBuilt)
    + range(filters.minPricePerSqm, filters.maxPricePerSqm) + range(filters.minFloorNumber, filters.maxFloorNumber)
    + ((filters.amenities ?? []).length > 0 ? 1 : 0);
}
