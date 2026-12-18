import { paths } from '@/src/app/router/paths';
import type { ExplorerFilters, ExplorerPropertyType } from './explorerTypes';

export const EXPLORER_PROPERTY_TYPES: readonly ExplorerPropertyType[] = ['any', 'apartment', 'house', 'villa', 'land', 'commercial'];

/**
 * The results page for the explorer's controls, using the URL the search
 * pages already read: `/search` for sale, `/rentals` for rent, with
 * `country` (a `BALKAN_COUNTRIES` key), `city` and `propertyType`. Empty and
 * "any" values are left out, so the URL is exactly as long as the choice.
 * Because it is only a URL, a refresh, a bookmark or a shared link gives the
 * same search.
 */
export function explorerSearchPath(filters: ExplorerFilters): string {
  const query = {
    country: filters.countryKey ?? undefined,
    city: filters.countryKey && filters.city ? filters.city : undefined,
    propertyType: filters.propertyType === 'any' ? undefined : filters.propertyType,
  };
  return filters.deal === 'rent' ? paths.rentals(query) : paths.search(query);
}

/** Narrowing guard for a value arriving from a <select>. */
export const isExplorerPropertyType = (value: string): value is ExplorerPropertyType =>
  (EXPLORER_PROPERTY_TYPES as readonly string[]).includes(value);
