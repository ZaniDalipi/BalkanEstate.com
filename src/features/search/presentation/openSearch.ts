import { navigate, type NavigateOptions } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import type { Filters } from '@/src/shared/types/property.types';
import { recallSearch, rememberSearch } from '../data/lastSearch';
import { RENT_DEFAULTS } from '../domain/searchDefaults';
import { AREA_PARAM, writeAreaParam } from '../domain/drawnArea';
import { filtersFromSearch, searchFromFilters } from '../domain/searchCriteria';

/** The filters last chosen on the buy page. */
export const lastSearchFilters = (): Filters => filtersFromSearch(recallSearch());

/**
 * Opens the buy page on the last search with `changes` applied. The search is
 * in the link, so a reload or a shared link shows the same.
 */
export function openSearch(changes: Partial<Filters>, options?: NavigateOptions): void {
    const search = searchFromFilters({ ...lastSearchFilters(), ...changes });
    // Also when it is empty: a bare `/search` would bring the old one back.
    rememberSearch(search);
    navigate(paths.search(Object.fromEntries(new URLSearchParams(search))), options);
}

/** Opens the rent page on `filters`. */
export function openRentals(filters: Filters, options?: NavigateOptions): void {
    // A search for a home to rent does not mean one already let, unless it says so.
    navigate(paths.rentals(Object.fromEntries(new URLSearchParams(searchFromFilters(filters, '', RENT_DEFAULTS)))), options);
}

/** Opens the buy page with no filters, whatever was searched before; on an area, when one is given. */
export function openUnfilteredSearch(drawnBoundsJSON: string | null = null): void {
    const area = writeAreaParam(drawnBoundsJSON);
    rememberSearch(area ? new URLSearchParams({ [AREA_PARAM]: area }).toString() : '');
    navigate(paths.search({ [AREA_PARAM]: area }));
}
