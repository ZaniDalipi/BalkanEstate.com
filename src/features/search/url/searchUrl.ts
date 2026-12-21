/**
 * The buy page's filters as a query string, and back.
 *
 * Only filters that differ from their default are written (`?beds=5`), under
 * the same names the properties API uses. The URL is untrusted input: a value
 * that does not parse is dropped, never passed on.
 */
import { initialFilters, type Filters } from '@/types';
import { BALKAN_COUNTRIES, normalizeCountryKey } from '@/constants/countries';
import { isPropertyTypeFilter } from '@/shared/types/property.types';
import { CONSTRUCTION_STATUSES } from '@/shared/property/construction';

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
const text: Read<string> = (raw) => raw.trim().slice(0, MAX_TEXT) || undefined;

type UrlKey = Exclude<keyof Filters, 'query' | 'listingType'>;

/** Every filter but the two handled apart; a new filter fails to type-check until added. */
const READERS: { [K in UrlKey]-?: Read<NonNullable<Filters[K]>> } = {
    country: (raw) => {
        const key = normalizeCountryKey(raw);
        return BALKAN_COUNTRIES[key] ? key : undefined;
    },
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

const URL_KEYS = Object.keys(READERS) as UrlKey[];
/** `q` is the typed text; `city` is the older spelling that links still use. */
const TEXT_PARAMS = ['q', 'city'];

/** True when the URL says anything about what to search for. */
export function hasSearchParams(search: string): boolean {
    const params = new URLSearchParams(search);
    return [...TEXT_PARAMS, ...URL_KEYS].some((key) => params.has(key));
}

/** The search a URL describes; anything it does not mention is at its default. */
export function filtersFromSearch(search: string): Filters {
    const params = new URLSearchParams(search);
    const found: Record<string, unknown> = {};
    for (const key of URL_KEYS) {
        const raw = params.get(key);
        if (raw === null) continue;
        const value = READERS[key](raw);
        if (value !== undefined) found[key] = value;
    }
    const query = text(params.get('q') ?? params.get('city') ?? '') ?? '';
    return { ...initialFilters, ...(found as Partial<Filters>), query };
}

/**
 * `current` with its filter parameters replaced by `filters`. Parameters that
 * are not filters (map position, campaign tags) are kept.
 */
export function searchFromFilters(filters: Filters, current = ''): string {
    const params = new URLSearchParams(current);
    [...TEXT_PARAMS, ...URL_KEYS].forEach((key) => params.delete(key));

    const query = filters.query.trim();
    if (query) params.set('q', query);

    for (const key of URL_KEYS) {
        const value = filters[key];
        if (value === null || value === undefined || value === initialFilters[key]) continue;
        // Unset in older saved searches and 'any' both mean "no filter".
        if (value === 'any' || (key === 'saleStatus' && value === 'available')) continue;
        if (Array.isArray(value)) {
            if (value.length > 0) params.set(key, value.join(','));
            continue;
        }
        if (key === 'requireKnownDistances' && value === false) continue;
        params.set(key, String(value));
    }
    return params.toString();
}
