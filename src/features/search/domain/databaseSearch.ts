import { initialFilters, type Filters } from '@/src/shared/types/property.types';

/** Number and choice filters the properties API reads under the same name. */
const SERVER_KEYS = [
    'maxBeds', 'minKitchens', 'minYearBuilt', 'maxYearBuilt', 'minParking', 'minFloorNumber', 'maxFloorNumber',
    'maxDistanceToCenter', 'maxDistanceToSea', 'maxDistanceToSchool', 'maxDistanceToHospital',
    'furnishing', 'heatingType', 'condition', 'viewType', 'energyRating', 'orientation', 'constructionStatus',
] as const satisfies readonly (keyof Filters)[];

/** Every filter that changes what the database answers. */
const DATABASE_KEYS = [
    ...SERVER_KEYS,
    'country', 'propertyType', 'sellerType', 'sortBy', 'has360Tour', 'hasDiscount', 'hasPriceIncrease',
    'minPrice', 'maxPrice', 'beds', 'baths', 'livingRooms', 'minSqft', 'maxSqft', 'minPricePerSqm', 'maxPricePerSqm',
    'maxDaysListed', 'hasOpenHouse', 'openHouseWeekend', 'openHouseThisWeek', 'hasAuction', 'auctionWithinDays',
] as const satisfies readonly (keyof Filters)[];

/**
 * What to ask the database for. Filters the page applies itself (typed text,
 * balcony, pool, amenities) are left at their default, so changing one of them
 * asks nothing new and is answered from the cache.
 */
export function serverSearchFilters(filters: Filters): Filters {
    const chosen = DATABASE_KEYS.flatMap((key) => (filters[key] === null || filters[key] === undefined ? [] : [[key, filters[key]]]));
    return { ...initialFilters, ...(Object.fromEntries(chosen) as Partial<Filters>), listingType: 'sale' };
}

/** The filters `getProperties` does not send by itself, as query parameters. */
export function extraSearchParams(filters: Filters): Record<string, string> {
    const extra: Record<string, string> = {};
    for (const key of SERVER_KEYS) {
        const value = filters[key];
        if (value !== null && value !== undefined && value !== 'any') extra[key] = String(value);
    }
    if (filters.has360Tour === true) extra.has360Tour = 'true';
    return extra;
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
