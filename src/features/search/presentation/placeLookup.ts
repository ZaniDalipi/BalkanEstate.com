import type { QueryClient } from '@tanstack/react-query';
import { getZoomFromBoundingBox, searchLocation } from '@/services/osmService';
import { filterProperties } from '@/utils/propertyUtils';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import type { Filters } from '@/types';
import { fetchSearchListings, searchListingsKey } from '../data/searchListingsApi';
import { areaAround, serverSearchFilters } from '../domain/databaseSearch';
import { frameSearchTarget, type MapTarget } from '../frameSearch';

/** How far around a place its listings may widen the map. */
const NEAR_KM = 25;
/** The map moves without the listings rather than keep the visitor waiting. */
const MAX_WAIT_MS = 1200;

/** Where a place is; null when the geocoder does not know it. `zoom` replaces the place's own. */
export async function locatePlace(query: string, country?: string, zoom?: number): Promise<MapTarget | null> {
    const countryName = country && country !== 'any' ? BALKAN_COUNTRIES[country]?.name ?? country : null;
    const [best] = await searchLocation(countryName ? `${query}, ${countryName}` : query).catch(() => []);
    return best ? { center: [Number(best.lat), Number(best.lon)], zoom: zoom ?? getZoomFromBoundingBox(best.boundingbox) } : null;
}

export const countryTarget = (country: string): MapTarget | null => {
    const data = BALKAN_COUNTRIES[country];
    return data ? { center: data.center, zoom: data.zoom } : null;
};

/** The place, widened until the listings the search finds around it are in view. */
export async function framePlace(queryClient: QueryClient, place: MapTarget, criteria: Filters): Promise<MapTarget> {
    const request = { filters: serverSearchFilters(criteria), area: areaAround(place.center, NEAR_KM), limit: 100 };
    const nearby = queryClient.fetchQuery({
        queryKey: searchListingsKey(request),
        queryFn: ({ signal }) => fetchSearchListings(request, signal),
        staleTime: 60 * 1000,
    }).catch(() => []);
    const tooLong = new Promise<never[]>((resolve) => { setTimeout(() => resolve([]), MAX_WAIT_MS); });
    const listings = await Promise.race([nearby, tooLong]);
    return frameSearchTarget(place, filterProperties(listings, criteria)) ?? place;
}
