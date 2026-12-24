import type { ExplorerFilters, ExplorerPropertyType } from './explorerTypes';

export const EXPLORER_PROPERTY_TYPES: readonly ExplorerPropertyType[] = ['any', 'apartment', 'house', 'villa', 'land', 'commercial'];

/**
 * The search the explorer's controls describe, in the terms the search pages
 * already read: the sale (`/search`) or rent (`/rentals`) page, with `country`
 * (a `BALKAN_COUNTRIES` key), `city` and `propertyType`. Empty and "any" values
 * are left out, so the URL is exactly as long as the choice.
 */
export function explorerSearchQuery(filters: ExplorerFilters): {
  page: 'search' | 'rentals';
  query: { country?: string; city?: string; propertyType?: string };
} {
  const query = {
    country: filters.countryKey ?? undefined,
    city: filters.countryKey && filters.city ? filters.city : undefined,
    propertyType: filters.propertyType === 'any' ? undefined : filters.propertyType,
  };
  return { page: filters.deal === 'rent' ? 'rentals' : 'search', query };
}

/** Narrowing guard for a value arriving from a <select>. */
export const isExplorerPropertyType = (value: string): value is ExplorerPropertyType =>
  (EXPLORER_PROPERTY_TYPES as readonly string[]).includes(value);
