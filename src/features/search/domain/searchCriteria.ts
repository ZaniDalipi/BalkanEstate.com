/**
 * A search page's filters as a query string, and back.
 *
 * Only filters that differ from the page's `defaults` are written (`?beds=5`),
 * under the same names the properties API uses. The URL is untrusted input: a value
 * that does not parse is dropped, never passed on.
 */
import { initialFilters, isPropertyTypeFilter, type Filters } from '@/src/shared/types/property.types';
import { BALKAN_COUNTRIES, normalizeCountryKey } from '@/src/shared/geo/countries';
import { AREA_PARAM } from './drawnArea';
import { CONSTRUCTION_STATUSES } from '@/src/shared/property/construction';

/** Reads one URL value; `undefined` means "not usable, leave the default". */
type Read<T> = (raw: string) => T | undefined;

const MAX_TEXT = 120;
const MAX_AMENITIES = 30;

const num: Read<number> = (raw) => {
    const value = raw.trim() === '' ? NaN : Number(raw);
    return Number.isFinite(value) && value >= 0 ? value : undefined;
};
const bool: Read<boolean> = (raw) => (raw === 'true' ? true : raw === 'false' ? false : undefined);
const oneOf = <T extends string>(...values: T[]): Read<T> => (raw) => values.find((v) => v === raw);
/** The typed text, trimmed and bounded. */
export const readText: Read<string> = (raw) => raw.trim().slice(0, MAX_TEXT) || undefined;

export type UrlKey = Exclude<keyof Filters, 'query'>;

/** Every filter but the typed text; a new filter fails to type-check until added. */
const READERS: { [K in UrlKey]-?: Read<NonNullable<Filters[K]>> } = {
    country: (raw) => {
        const key = normalizeCountryKey(raw);
        return BALKAN_COUNTRIES[key] ? key : undefined;
    },
    listingType: oneOf('any', 'sale', 'rent'),
    propertyType: (raw) => (isPropertyTypeFilter(raw) ? (raw as Filters['propertyType']) : undefined),
    minPrice: num,
    maxPrice: num,
    beds: num,
    maxBeds: num,
    baths: num,
    livingRooms: num,
    minKitchens: num,
    minSqft: num,
    maxSqft: num,
    minPricePerSqm: num,
    maxPricePerSqm: num,
    sortBy: (raw) => (/^[a-z_-]{1,30}$/.test(raw) ? raw : undefined),
    sellerType: oneOf('any', 'agent', 'private'),
    minYearBuilt: num,
    maxYearBuilt: num,
    minParking: num,
    furnishing: oneOf('any', 'furnished', 'semi-furnished', 'unfurnished'),
    heatingType: oneOf('any', 'central', 'electric', 'gas', 'oil', 'heat-pump', 'solar', 'wood', 'none'),
    condition: oneOf('any', 'new', 'excellent', 'good', 'fair', 'needs-renovation'),
    viewType: oneOf('any', 'sea', 'mountain', 'city', 'park', 'garden', 'street'),
    energyRating: oneOf('any', 'A+', 'A', 'B', 'C', 'D', 'E', 'F', 'G'),
    orientation: oneOf('any', 'north', 'south', 'east', 'west', 'northEast', 'northWest', 'southEast', 'southWest'),
    constructionStatus: oneOf('any', ...CONSTRUCTION_STATUSES),
    saleStatus: oneOf('available', 'closed', 'all'),
    hasBalcony: bool,
    hasTerrace: bool,
    hasBasement: bool,
    hasGarden: bool,
    hasElevator: bool,
    hasSecurity: bool,
    hasAirConditioning: bool,
    hasPool: bool,
    petsAllowed: bool,
    has360Tour: bool,
    hasDiscount: bool,
    hasPriceIncrease: bool,
    hasOpenHouse: bool,
    openHouseWeekend: bool,
    openHouseThisWeek: bool,
    hasAuction: bool,
    auctionWithinDays: num,
    maxDaysListed: num,
    minFloorNumber: num,
    maxFloorNumber: num,
    maxDistanceToCenter: num,
    maxDistanceToSea: num,
    maxDistanceToSchool: num,
    maxDistanceToHospital: num,
    requireKnownDistances: bool,
    amenities: (raw) => {
        const list = raw.split(',').map((a) => a.trim().slice(0, MAX_TEXT)).filter(Boolean);
        return list.length > 0 ? list.slice(0, MAX_AMENITIES) : undefined;
    },
};

const ALL_KEYS = Object.keys(READERS) as UrlKey[];
/** What a page is about unless its default is 'any': rentals stay rentals whatever a link or a sentence says. */
const PAGE_KEYS = ['listingType', 'propertyType'] as const;
const isFixed = (key: UrlKey, defaults: Filters) => PAGE_KEYS.some((k) => k === key && defaults[k] !== 'any');

/** The filters a page with these defaults keeps in its link. */
export const urlKeys = (defaults: Filters): UrlKey[] => ALL_KEYS.filter((key) => !isFixed(key, defaults));

/** `next` with what the page is about put back. */
export function keepToPage(next: Filters, defaults: Filters): Filters {
    const fixed = PAGE_KEYS.filter((key) => isFixed(key, defaults)).map((key) => [key, defaults[key]]);
    return { ...next, ...(Object.fromEntries(fixed) as Partial<Filters>) };
}

/** `q` is the typed text; the others are older spellings that links still use. */
export const OLD_TEXT_PARAMS = ['city', 'destination'] as const;
const TEXT_PARAMS = ['q', ...OLD_TEXT_PARAMS];

/** One raw URL value of a filter; null when it is not usable. */
export const readFilter = (key: UrlKey, raw: string): NonNullable<Filters[UrlKey]> | null => READERS[key](raw) ?? null;

/** A filter's URL text; null when it is at its default, so the link stays short. */
export function writeFilter(key: UrlKey, value: Filters[UrlKey], defaults: Filters = initialFilters): string | null {
    // Unset in older saved searches and 'any' both mean "no filter".
    if (value === null || value === undefined || value === 'any' || value === defaults[key]) return null;
    // Sorted, so the same choices always give the same link.
    if (Array.isArray(value)) return value.length > 0 ? [...value].sort().join(',') : null;
    if (key === 'requireKnownDistances' && value === false) return null;
    return String(value);
}

/** True when the URL says anything about what to search for. */
export function hasSearchParams(search: string): boolean {
    const params = new URLSearchParams(search);
    return [...TEXT_PARAMS, AREA_PARAM, ...urlKeys(initialFilters)].some((key) => params.has(key));
}

/** The search a URL describes; anything it does not mention is at its default. */
export function filtersFromSearch(search: string, defaults: Filters = initialFilters): Filters {
    const params = new URLSearchParams(search);
    const found: Record<string, unknown> = {};
    for (const key of urlKeys(defaults)) {
        const raw = params.get(key);
        if (raw === null) continue;
        const value = readFilter(key, raw);
        if (value !== null) found[key] = value;
    }
    const query = readText(TEXT_PARAMS.map((name) => params.get(name)).find((text) => text !== null) ?? '') ?? '';
    return { ...defaults, ...(found as Partial<Filters>), query };
}

/**
 * `current` with its filter parameters replaced by `filters`. Parameters that
 * are not filters (map position, campaign tags) are kept.
 */
export function searchFromFilters(filters: Filters, current = '', defaults: Filters = initialFilters): string {
    const params = new URLSearchParams(current);
    const keys = urlKeys(defaults);
    [...TEXT_PARAMS, ...keys].forEach((key) => params.delete(key));

    const query = filters.query.trim();
    if (query) params.set('q', query);

    for (const key of keys) {
        const value = writeFilter(key, filters[key], defaults);
        if (value !== null) params.set(key, value);
    }
    return params.toString();
}
