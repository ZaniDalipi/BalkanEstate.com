import type { Filters } from '@/src/shared/types';
import type { SoftIconName } from '@/src/shared/illustrations/types';

/**
 * The search form's option tables: the values each control offers and the
 * translation key (with an English fallback, where the control had one) that
 * labels it. The controls render these in order.
 */

export interface LabelledOption<V extends string = string> {
    value: V;
    /** Translation key; shown as is when `literal` is set. */
    label: string;
    fallback?: string;
    literal?: boolean;
}

export const SORT_OPTIONS: readonly LabelledOption[] = [
    { value: 'newest', label: 'search:sort.newest' },
    { value: 'oldest', label: 'search:sort.oldest' },
    { value: 'price_asc', label: 'search:sort.priceAsc' },
    { value: 'price_desc', label: 'search:sort.priceDesc' },
    { value: 'beds_desc', label: 'search:sort.bedsDesc' },
    { value: 'baths_desc', label: 'search:sort.bathsDesc' },
    { value: 'sqft_desc', label: 'search:sort.areaDesc' },
    { value: 'sqft_asc', label: 'search:sort.areaAsc' },
    { value: 'year_built_desc', label: 'search:sort.yearBuiltDesc' },
    { value: 'featured', label: 'search:sort.featured' },
    { value: 'price_reduced', label: 'search:sort.priceReduced' },
    { value: 'events_soonest', label: 'search:sort.eventsSoonest', fallback: 'Soonest open house / auction' },
];
/** Offered only while text is typed. */
export const RELEVANCE_OPTION: LabelledOption = { value: 'relevance', label: 'search:sort.relevance' };

export const DAYS_LISTED_OPTIONS: readonly LabelledOption[] = [
    { value: '', label: 'search:options.any' },
    { value: '1', label: 'search:filters.last24h', fallback: 'Last 24 hours' },
    { value: '3', label: 'search:filters.last3Days', fallback: 'Last 3 days' },
    { value: '7', label: 'search:filters.last7Days', fallback: 'Last 7 days' },
    { value: '30', label: 'search:filters.last30Days', fallback: 'Last 30 days' },
];

export const CONSTRUCTION_OPTIONS: readonly LabelledOption[] = [
    { value: 'any', label: 'search:options.any' },
    { value: 'ready', label: 'search:constructionOptions.ready', fallback: 'Ready to move in' },
    { value: 'under-construction', label: 'search:constructionOptions.underConstruction', fallback: 'Under construction' },
];

const keyed = (prefix: string, values: readonly string[]): LabelledOption[] =>
    values.map(value => ({ value, label: `search:${prefix}.${value}` }));

export const FURNISHING_OPTIONS = keyed('furnishingOptions', ['any', 'furnished', 'semi-furnished', 'unfurnished']);
export const HEATING_OPTIONS = keyed('heatingOptions', ['any', 'central', 'electric', 'gas', 'oil', 'heat-pump', 'solar', 'wood', 'none']);
export const CONDITION_OPTIONS = keyed('conditionOptions', ['any', 'new', 'excellent', 'good', 'fair', 'needs-renovation']);
export const VIEW_OPTIONS = keyed('viewOptions', ['any', 'sea', 'mountain', 'city', 'park', 'garden', 'street']);
export const ENERGY_OPTIONS: readonly LabelledOption[] = [
    { value: 'any', label: 'search:options.any' },
    ...['A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'].map(value => ({ value, label: value, literal: true })),
];
export const ORIENTATION_OPTIONS: readonly LabelledOption[] = [
    { value: 'any', label: 'search:options.any' },
    ...([
        ['north', 'North'], ['northEast', 'North-east'], ['east', 'East'], ['southEast', 'South-east'],
        ['south', 'South'], ['southWest', 'South-west'], ['west', 'West'], ['northWest', 'North-west'],
    ] as const).map(([value, fallback]) => ({ value, label: `search:orientationOptions.${value}`, fallback })),
];

export type AmenitySwitchField =
    'hasBalcony' | 'hasTerrace' | 'hasBasement' | 'hasGarden' | 'hasElevator' | 'hasSecurity' | 'hasAirConditioning' | 'hasPool' | 'petsAllowed' | 'has360Tour';

/** The yes / any / no switches, with their icon names. */
export const AMENITY_SWITCHES: readonly {
    field: AmenitySwitchField; label: string; icon: SoftIconName; fallback?: string;
}[] = [
    { field: 'hasBalcony', label: 'search:amenities.balcony', icon: 'balcony' },
    { field: 'hasTerrace', label: 'search:amenities.terrace', icon: 'sun', fallback: 'Terrace' },
    { field: 'hasBasement', label: 'search:amenities.basement', icon: 'cube', fallback: 'Basement' },
    { field: 'hasGarden', label: 'search:amenities.garden', icon: 'leaf' },
    { field: 'hasElevator', label: 'search:amenities.elevator', icon: 'elevator' },
    { field: 'hasSecurity', label: 'search:amenities.security', icon: 'shield' },
    { field: 'hasAirConditioning', label: 'search:amenities.airConditioning', icon: 'snowflake' },
    { field: 'hasPool', label: 'search:amenities.pool', icon: 'pool' },
    { field: 'petsAllowed', label: 'search:amenities.petsAllowed', icon: 'paw' },
    { field: 'has360Tour', label: 'search:amenities.has360Tour', icon: 'tour360' },
];

export type DistanceField = 'maxDistanceToCenter' | 'maxDistanceToSea' | 'maxDistanceToSchool' | 'maxDistanceToHospital';

export const DISTANCE_FIELDS: readonly { field: DistanceField; label: string; icon: SoftIconName }[] = [
    { field: 'maxDistanceToCenter', label: 'search:distance.toCenter', icon: 'city' },
    { field: 'maxDistanceToSea', label: 'search:distance.toSea', icon: 'sea' },
    { field: 'maxDistanceToSchool', label: 'search:distance.toSchool', icon: 'landmark' },
    { field: 'maxDistanceToHospital', label: 'search:distance.toHospital', icon: 'shield' },
];

/** The basic filters that are set, for the folded panel's badge. */
export const activeBasicFilterCount = (f: Filters): number => [
    f.query, f.minPrice, f.maxPrice, f.minSqft, f.maxSqft, f.minPricePerSqm, f.maxPricePerSqm, f.maxDaysListed,
    f.hasDiscount, f.hasPriceIncrease, f.hasOpenHouse, f.openHouseWeekend, f.hasAuction, f.auctionWithinDays,
    f.saleStatus && f.saleStatus !== 'available' ? f.saleStatus : null,
].filter(v => v !== null && v !== undefined && v !== '' && v !== false).length;

/** A typed amount: its digits as a number ("€120.000" → 120000), or null without any. */
export const digitsToNumber = (value: string): number | null => {
    const n = parseInt(value.replace(/\D/g, ''), 10);
    return isNaN(n) ? null : n;
};

/** An amount as the form shows it: German grouping ("120.000"), empty for none or zero. */
export const formatAmount = (value: number | null | undefined): string => (value ? value.toLocaleString('de-DE') : '');
