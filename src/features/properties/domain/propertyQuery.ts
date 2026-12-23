import type { Filters } from '@/src/shared/types';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { eventSearchParams } from '@/src/shared/search/events/eventSearchParams';
import type { MyListingsFilters } from './myListings';

/** Extra query parameters; a list repeats its parameter. */
export type ExtraParams = Record<string, string | string[]>;

export interface PropertyListOptions {
  /** How many homes to return; 1,000 when not given. */
  limit?: number;
  extra?: ExtraParams;
}

/**
 * Adds the listing search's parameters: the extras first, then each filter that is set,
 * leaving out the "any" choices, then the open house / auction filters.
 */
export function addSearchParams(params: URLSearchParams, filters?: Filters, extra: ExtraParams = {}, now = new Date()): void {
  for (const [key, value] of Object.entries(extra)) {
    for (const one of [value].flat()) params.append(key, one);
  }
  if (!filters) return;

  const add = (key: string, value: number | null | undefined) => {
    if (value != null) params.append(key, value.toString());
  };
  const addChoice = (key: string, value: string | undefined) => {
    if (value && value !== 'any') params.append(key, value);
  };

  if (filters.query) params.append('query', filters.query);
  // Listings store the country's name, filters hold its key.
  const country = BALKAN_COUNTRIES[filters.country];
  if (country) params.append('country', country.name);
  add('minPrice', filters.minPrice);
  add('maxPrice', filters.maxPrice);
  add('beds', filters.beds);
  add('baths', filters.baths);
  add('livingRooms', filters.livingRooms);
  add('minSqft', filters.minSqft);
  add('maxSqft', filters.maxSqft);
  if (filters.sortBy) params.append('sortBy', filters.sortBy);
  addChoice('sellerType', filters.sellerType);
  addChoice('propertyType', filters.propertyType);
  addChoice('listingType', filters.listingType);
  add('minPricePerSqm', filters.minPricePerSqm);
  add('maxPricePerSqm', filters.maxPricePerSqm);
  add('maxDaysListed', filters.maxDaysListed);
  if (filters.hasDiscount === true) params.append('hasDiscount', 'true');
  if (filters.hasPriceIncrease === true) params.append('hasPriceIncrease', 'true');
  for (const [key, value] of eventSearchParams(filters, now)) params.append(key, value);
}

/** The query string of a list request: the limit, then the search parameters. */
export function propertyListQuery(filters?: Filters, options?: PropertyListOptions, now = new Date()): string {
  const params = new URLSearchParams({ limit: String(options?.limit || 1000) });
  addSearchParams(params, filters, options?.extra, now);
  return params.toString();
}

/** The query string of a map-clusters request: the search parameters only. */
export function mapClustersQuery(filters: Filters, extra?: ExtraParams, now = new Date()): string {
  const params = new URLSearchParams();
  addSearchParams(params, filters, extra, now);
  return params.toString();
}

/** The query string of one chunk of the user's listings (filtered and sorted on the server). */
export function myListingsQuery(params: MyListingsFilters & { offset: number; limit: number }): string {
  const qs = new URLSearchParams({ offset: String(params.offset), limit: String(params.limit) });
  if (params.status && params.status !== 'all') qs.set('status', params.status);
  if (params.listingType) qs.set('listingType', params.listingType);
  if (params.role) qs.set('role', params.role);
  if (params.search?.trim()) qs.set('search', params.search.trim());
  return qs.toString();
}
