import { initialFilters, type Filters } from '@/src/shared/types';

/** The page is luxury villas; the market is the tabs. */
export const VILLA_DEFAULTS: Partial<Filters> = { listingType: 'rent', propertyType: 'luxury-villa' };

/** Which luxury villas to show: both markets, only rentals, or only for-sale. */
export type VillaListingMode = 'any' | 'rent' | 'sale';

/** The listing type a market tab stands for. */
export const villaMarket = (mode: VillaListingMode): Filters['listingType'] => (mode === 'any' ? 'any' : mode);

/** What the list locks over the applied filters: always villas, in the market picked. */
export const villaListLocks = (mode: VillaListingMode): Partial<Filters> => ({ propertyType: 'luxury-villa', listingType: villaMarket(mode) });

/** The filters the page starts from, with a linked destination in the box. */
export const initialVillaFilters = (destination: string): Filters => ({
    ...initialFilters,
    ...VILLA_DEFAULTS,
    ...(destination ? { query: destination } : {}),
});

/** The form holds a search worth saving (the type is locked, so it does not count). */
export const isVillaFormSearchActive = (f: Filters): boolean =>
    f.query.trim() !== '' || f.minPrice !== null || f.maxPrice !== null || f.beds !== null || f.baths !== null;

/**
 * What a saved villa search keeps, for every kind of save: the form (or the
 * plain filters for "save this area"), as villas, in the market being browsed.
 */
export const villaSaveFilters = (filters: Filters, mode: VillaListingMode, isAreaOnly: boolean): Filters => ({
    ...(isAreaOnly ? initialFilters : filters),
    ...villaListLocks(mode),
});

/** Longest destination accepted from the URL: a search box, not an essay. */
export const MAX_DESTINATION_LENGTH = 80;

export interface VillaDeepLink {
    destination: string;
    focus: { center: [number, number]; zoom: number } | null;
}

/**
 * Reads `?destination=&lat=&lng=&zoom=`, how the home-page destination hero
 * hands a place over. Everything is untrusted: the destination is trimmed and
 * capped, and the position must be finite and inside real lat/lng and zoom
 * ranges, or it is dropped as a whole.
 */
export function readVillaDeepLink(search: string): VillaDeepLink {
    let destination = '';
    let focus: VillaDeepLink['focus'] = null;
    try {
        const params = new URLSearchParams(search);
        destination = (params.get('destination') ?? '').trim().slice(0, MAX_DESTINATION_LENGTH);
        const lat = Number(params.get('lat'));
        const lng = Number(params.get('lng'));
        const zoom = Number(params.get('zoom'));
        const inRange =
            Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
            Number.isFinite(lng) && lng >= -180 && lng <= 180 &&
            Number.isFinite(zoom) && zoom >= 1 && zoom <= 20;
        if (inRange) focus = { center: [lat, lng], zoom };
    } catch {
        // A malformed query string: the unfiltered defaults.
    }
    return { destination, focus };
}
