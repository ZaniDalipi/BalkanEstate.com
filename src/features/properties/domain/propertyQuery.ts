import type { Filters } from '@/src/shared/types';
import type { MyListingsFilters } from './myListings';

export interface PropertyListOptions {
  /** How many homes to return; 1,000 when not given. */
  limit?: number;
  status?: 'sold' | 'rented';
}

/**
 * The query string of a list request: the limit and status, then each filter that is set,
 * leaving out the "any" choices. The open-house and auction filters are not sent: no
 * caller of the list request uses them (the search pages filter those homes themselves).
 */
export function propertyListQuery(filters?: Filters, options?: PropertyListOptions): string {
  const params = new URLSearchParams();
  params.append('limit', String(options?.limit || 1000));
  if (options?.status) params.append('status', options.status);
  if (!filters) return params.toString();

  const add = (key: string, value: number | null | undefined) => {
    if (value != null) params.append(key, value.toString());
  };
  const addChoice = (key: string, value: string | undefined) => {
    if (value && value !== 'any') params.append(key, value);
  };

  if (filters.query) params.append('query', filters.query);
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
