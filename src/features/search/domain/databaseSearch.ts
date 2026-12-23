import { initialFilters, type Filters } from '@/src/shared/types/property.types';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { foldText, isStopWord, parseSearchQuery } from '@/src/shared/search';

/** Number and choice filters the properties API reads under the same name. */
const SERVER_KEYS = [
    'maxBeds', 'minKitchens', 'minYearBuilt', 'maxYearBuilt', 'minParking', 'minFloorNumber', 'maxFloorNumber',
    'maxDistanceToCenter', 'maxDistanceToSea', 'maxDistanceToSchool', 'maxDistanceToHospital',
    'furnishing', 'heatingType', 'condition', 'viewType', 'energyRating', 'orientation', 'constructionStatus',
] as const satisfies readonly (keyof Filters)[];

/** Yes/no features the server looks for in the whole listing, ticked or written. */
const FEATURE_FLAGS = [
    'hasBalcony', 'hasTerrace', 'hasBasement', 'hasGarden', 'hasElevator', 'hasSecurity',
    'hasAirConditioning', 'hasPool', 'petsAllowed',
] as const satisfies readonly (keyof Filters)[];

/** Every filter that changes what the database answers. */
const DATABASE_KEYS = [
    ...SERVER_KEYS, ...FEATURE_FLAGS, 'amenities',
    'country', 'propertyType', 'saleStatus', 'sellerType', 'sortBy', 'has360Tour', 'hasDiscount', 'hasPriceIncrease',
    'minPrice', 'maxPrice', 'beds', 'baths', 'livingRooms', 'minSqft', 'maxSqft', 'minPricePerSqm', 'maxPricePerSqm',
    'maxDaysListed', 'requireKnownDistances', 'hasOpenHouse', 'openHouseWeekend', 'openHouseThisWeek', 'hasAuction', 'auctionWithinDays',
] as const satisfies readonly (keyof Filters)[];

/**
 * What to ask the database for. The typed text is asked for separately (see
 * `databaseText`): it widens what is loaded, the page decides what matches.
 * Only a country's name on its own is taken as the filter it is.
 */
export function serverSearchFilters(filters: Filters): Filters {
    const chosen = DATABASE_KEYS.flatMap((key) => (filters[key] === null || filters[key] === undefined ? [] : [[key, filters[key]]]));
    const asked: Filters = { ...initialFilters, ...(Object.fromEntries(chosen) as Partial<Filters>), listingType: filters.listingType };
    // "Albania" typed in the box asks for the country, which the text index does not hold.
    return asked.country === 'any' ? { ...asked, country: countryNamed(filters.query) ?? 'any' } : asked;
}

/** The filters `getProperties` does not send by itself, as query parameters. */
export function extraSearchParams(filters: Filters): Record<string, string | string[]> {
    const extra: Record<string, string | string[]> = {};
    for (const key of SERVER_KEYS) {
        const value = filters[key];
        if (value !== null && value !== undefined && value !== 'any') extra[key] = String(value);
    }
    // Left out where it is what the server answers anyway.
    if (filters.saleStatus && (filters.saleStatus !== 'available' || filters.listingType === 'rent')) extra.saleStatus = filters.saleStatus;
    if (filters.has360Tour === true) extra.has360Tour = 'true';
    if (filters.requireKnownDistances === true) extra.requireKnownDistances = 'true';
    const flags = FEATURE_FLAGS.filter((flag) => filters[flag] === true);
    if (flags.length > 0) extra.flags = flags.join(',');
    if (filters.amenities.length > 0) extra.features = [...filters.amenities].sort();
    // Luxury villas have their own page; without this they would use up the limit.
    if (filters.propertyType === 'any') extra.excludePropertyType = 'luxury-villa';
    return extra;
}

/** The country the typed text names, when it says nothing else. */
export function countryNamed(query: string): string | null {
    const words = foldText(parseSearchQuery(query).text);
    if (!words) return null;
    return Object.entries(BALKAN_COUNTRIES).find(([, country]) => foldText(country.name) === words)?.[0] ?? null;
}

const COUNTRY_WORDS = new Set(
    Object.values(BALKAN_COUNTRIES).flatMap((country) => foldText(country.name).split(/\s+/)),
);

/**
 * The typed text for the database's text index, every word required, or null
 * when nothing in it can be looked up. Words the page ignores ("in") are left
 * out, and so are country names: the text index does not cover that field.
 */
export function databaseText(query: string): string | null {
    const words = parseSearchQuery(query).text.split(/[^\p{L}\p{N}]+/u)
        .filter((word) => word.length > 1 && !isStopWord(foldText(word)) && !COUNTRY_WORDS.has(foldText(word)));
    return words.length > 0 ? words.map((word) => `"${word}"`).join(' ') : null;
}

/** The part of the typed text that is searched for: "3 bed villa in Budva" moves filters and leaves "in Budva". */
export function searchedText(query: string): string {
    const { text, phrases, exclusions, hasIntent } = parseSearchQuery(query);
    if (!hasIntent) return query.trim();
    return [text, ...phrases.map((phrase) => `"${phrase}"`), ...exclusions.map((word) => `-${word}`)].filter(Boolean).join(' ');
}

export interface SearchArea {
    south: number;
    west: number;
    north: number;
    east: number;
}

/**
 * The map view rounded outwards to a grid that scales with the zoom, so a
 * small pan asks the same question and is answered from the cache.
 */
export function searchArea(boundsJSON: string | null): SearchArea | null {
    if (!boundsJSON) return null;
    try {
        const { _southWest: sw, _northEast: ne } = JSON.parse(boundsJSON);
        const span = Math.max(ne.lat - sw.lat, ne.lng - sw.lng);
        if (!Number.isFinite(span) || span <= 0) return null;
        const step = 2 ** Math.ceil(Math.log2(span / 4));
        return {
            south: Math.floor(sw.lat / step) * step,
            west: Math.floor(sw.lng / step) * step,
            north: Math.ceil(ne.lat / step) * step,
            east: Math.ceil(ne.lng / step) * step,
        };
    } catch {
        return null;
    }
}

/** The square of `km` around a point: where a searched place looks for listings. */
export function areaAround([lat, lng]: readonly [number, number], km: number): SearchArea {
    const dLat = km / 111;
    const dLng = dLat / Math.cos((lat * Math.PI) / 180);
    return { south: lat - dLat, west: lng - dLng, north: lat + dLat, east: lng + dLng };
}
