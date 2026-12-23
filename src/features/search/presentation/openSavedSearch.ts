import { navigate } from '@/src/app/router/navigation';
import { paths, type QueryInit } from '@/src/app/router/paths';
import { initialFilters, type Filters } from '@/src/shared/types/property.types';
import type { SavedSearch } from '@/src/shared/types/saved.types';
import { rememberSearch } from '../data/lastSearch';
import { AREA_PARAM, writeAreaParam } from '../domain/drawnArea';
import { RENT_DEFAULTS, VILLA_DEFAULTS } from '../domain/searchDefaults';
import { searchFromFilters } from '../domain/searchCriteria';

interface SearchPage {
    defaults: Filters;
    path: (query?: QueryInit) => string;
}

const BUY: SearchPage = { defaults: initialFilters, path: paths.search };
const RENT: SearchPage = { defaults: RENT_DEFAULTS, path: paths.rentals };
const VILLAS: SearchPage = { defaults: VILLA_DEFAULTS, path: paths.villas };

/** The page a search was made on: luxury villas are only listed on their own. */
const pageOf = ({ propertyType, listingType }: Filters): SearchPage =>
    propertyType === 'luxury-villa' ? VILLAS : listingType === 'rent' ? RENT : BUY;

/** Opens a saved search where it was made, with every filter and the drawn area in the link. */
export function openSavedSearch({ filters, drawnBoundsJSON }: Pick<SavedSearch, 'filters' | 'drawnBoundsJSON'>): void {
    // Filters added since it was saved are at their default.
    const chosen: Filters = { ...initialFilters, ...filters };
    const page = pageOf(chosen);
    const params = new URLSearchParams(searchFromFilters(chosen, '', page.defaults));
    const area = writeAreaParam(drawnBoundsJSON);
    if (area) params.set(AREA_PARAM, area);
    if (page === BUY) rememberSearch(params.toString());
    navigate(page.path(Object.fromEntries(params)));
}
