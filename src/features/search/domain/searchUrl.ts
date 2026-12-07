import type { Filters } from '@/src/shared/types';
import { normalizeCountryKey } from '@/src/shared/geo/countries';
import { isPropertyTypeFilter, type PropertyTypeFilter } from '@/shared/types/property.types';
import { countryName } from './countryTargets';

/**
 * What the search page's URL asks for when it opens. The URL is read once, on
 * mount, and never written back. Two forms:
 *   - `?lat=…&lng=…[&zoom=…]`: a point (a saved measurement, a shared spot);
 *   - `?city=…|q=…`, `?country=…`, `?propertyType=…`: a place and a type.
 * A point wins when both are there.
 */
export type SearchUrlIntent =
    | { kind: 'point'; lat: number; lng: number; zoom: number }
    | { kind: 'place'; city: string | null; country: string | null; propertyType: PropertyTypeFilter | null }
    | null;

export const readSearchUrl = (search: string): SearchUrlIntent => {
    const params = new URLSearchParams(search);
    const lat = params.get('lat');
    const lng = params.get('lng');
    if (lat && lng) {
        const point = { lat: parseFloat(lat), lng: parseFloat(lng) };
        if (isNaN(point.lat) || isNaN(point.lng)) return null;
        const zoom = params.get('zoom');
        return { kind: 'point', ...point, zoom: zoom ? parseInt(zoom, 10) : 18 };
    }

    const city = params.get('city') || params.get('q');
    const countryRaw = params.get('country');
    const propertyType = params.get('propertyType');
    if (!city && !countryRaw && !propertyType) return null;
    return {
        kind: 'place',
        city,
        // "North Macedonia" → "north-macedonia", "Bosnia and Herzegovina" → "bosnia-herzegovina".
        country: countryRaw ? normalizeCountryKey(countryRaw) : null,
        // The URL is untrusted input: only a type the app knows is kept.
        propertyType: isPropertyTypeFilter(propertyType) ? propertyType : null,
    };
};

/** The filters with the URL's place and type applied. */
export const filtersFromUrl = (
    filters: Filters,
    intent: Extract<SearchUrlIntent, { kind: 'place' }>,
): Filters => ({
    ...filters,
    ...(intent.city ? { query: intent.city } : {}),
    ...(intent.country ? { country: intent.country } : {}),
    ...(intent.propertyType ? { propertyType: intent.propertyType } : {}),
});

/**
 * The geocoder lookup for the URL's city: with its country when one is
 * given (city zoom 12), alone otherwise (zoom 13). Null without a city.
 */
export const urlCityLookup = (
    intent: Extract<SearchUrlIntent, { kind: 'place' }>,
): { query: string; zoom: number } | null => {
    if (!intent.city) return null;
    return intent.country
        ? { query: `${intent.city}, ${countryName(intent.country)}`, zoom: 12 }
        : { query: intent.city, zoom: 13 };
};
