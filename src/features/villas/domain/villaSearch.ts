import { initialFilters, type Filters, type Property } from '@/src/shared/types';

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

/**
 * How many filters are set, for the filter button's badge and the Reset
 * button. The market counts (Reset clears it too, so "For Sale" must not hide
 * the Reset that undoes it), and so does a non-default status (on touch it
 * sits in the filter sheet), and each amenity.
 */
export function villaActiveFilterCount(filters: Filters, mode: VillaListingMode): number {
    const flags = filters as Filters & { hasPool?: boolean; hasGarden?: boolean };
    let count = 0;
    if (filters.query && filters.query.trim()) count++;
    if (filters.country && filters.country !== 'any') count++;
    if (filters.minPrice != null) count++;
    if (filters.maxPrice != null) count++;
    if (filters.beds != null) count++;
    if (filters.baths != null) count++;
    if (filters.viewType && filters.viewType !== 'any') count++;
    if (flags.hasPool === true) count++;
    if (flags.hasGarden === true) count++;
    if (filters.furnishing && filters.furnishing !== 'any') count++;
    if (mode !== 'any') count++;
    if (filters.saleStatus && filters.saleStatus !== 'available') count++;
    count += ((filters.amenities as string[] | undefined) ?? []).length;
    return count;
}

/** The lowest price among the listed villas ("from €X" in the results bar), if any. */
export function lowestListedPrice(properties: Property[]): number | null {
    if (properties.length === 0) return null;
    const prices = properties.map(p => p.price).filter(Boolean);
    return prices.length > 0 ? Math.min(...prices) : null;
}

/** The lowest real price in the whole collection (the hero's "from €X"), if any. */
export function lowestCollectionPrice(properties: Property[]): number | null {
    const prices = properties.map(p => p.price).filter((n): n is number => typeof n === 'number' && n > 0);
    return prices.length > 0 ? Math.min(...prices) : null;
}

/** A patch of several filters, without the fields the villas page locks (type and market). */
export const villaFilterPatch = (patch: Partial<Filters>): Partial<Filters> =>
  Object.fromEntries(
    Object.entries(patch).filter(([key]) => key !== 'propertyType' && key !== 'listingType'),
  ) as Partial<Filters>;
