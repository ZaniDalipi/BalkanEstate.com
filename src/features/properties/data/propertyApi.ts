import { apiRequest } from '@/src/infrastructure/api';
import type { Filters, Property } from '@/src/shared/types';
import { transformBackendProperty } from '../domain/propertyFromRecord';
import type { PropertyRecord } from '../domain/propertyRecord';
import { listingFromSearchRow, type SearchListingRow } from '../domain/searchListingRow';
import { myListingsQuery, propertyListQuery, type PropertyListOptions } from '../domain/propertyQuery';
import type { MyListingsCounts, MyListingsFilters, MyListingsPage } from '../domain/myListings';

interface ListReply {
  properties: PropertyRecord[];
  pagination?: unknown;
}

/** Homes on the market (or sold / rented), filtered on the server. */
export const getProperties = async (filters?: Filters, options?: PropertyListOptions): Promise<Property[]> => {
  const reply = await apiRequest<ListReply>(`/properties?${propertyListQuery(filters, options)}`);
  return reply.properties.map(transformBackendProperty);
};

/** Which listings a search page holds in full; the keys are sent in this order, then `limit=3000`. */
export interface SearchListingsQuery {
  listingType?: 'rent';
  propertyType?: 'luxury-villa';
  excludePropertyType?: 'luxury-villa';
}

/**
 * Every listing of one kind, filtered on the page rather than the server (the
 * rentals and villas pages): one request, read with the pages' own mapper.
 * `total` is the server's count when it sends one.
 */
export const getSearchListings = async (
  query: SearchListingsQuery,
  opts: { defaultListingType?: 'rent'; signal?: AbortSignal } = {},
): Promise<{ properties: Property[]; total: number | undefined }> => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
  params.set('limit', '3000');
  const reply = await apiRequest<{ properties?: SearchListingRow[]; pagination?: { total?: number } }>(
    `/properties?${params.toString()}`, { signal: opts.signal },
  );
  return {
    properties: (reply.properties ?? []).map(row => listingFromSearchRow(row, { defaultListingType: opts.defaultListingType })),
    total: reply.pagination?.total,
  };
};

export const getProperty = async (id: string): Promise<Property> => {
  const reply = await apiRequest<{ property: PropertyRecord }>(`/properties/${id}`);
  return transformBackendProperty(reply.property);
};

/** A seller's active, sold and rented homes. */
export const getPropertiesBySellerId = async (sellerId: string): Promise<Property[]> => {
  const replies = await Promise.all((['active', 'sold', 'rented'] as const).map(status =>
    apiRequest<ListReply>(`/properties?sellerId=${sellerId}&status=${status}&limit=1000`)));
  return replies.flatMap(reply => reply.properties).map(transformBackendProperty);
};

export const getMyListings = async (role?: 'agent' | 'private_seller'): Promise<Property[]> => {
  const url = role ? `/properties/my/listings?role=${role}` : '/properties/my/listings';
  const reply = await apiRequest<ListReply>(url, { requiresAuth: true });
  return reply.properties.map(transformBackendProperty);
};

/** One chunk of the current user's listings, filtered and sorted on the server (active first, then newest). */
export const getMyListingsPage = async (
  params: MyListingsFilters & { offset: number; limit: number },
): Promise<MyListingsPage> => {
  const reply = await apiRequest<{
    properties: PropertyRecord[];
    pagination: { total: number; hasMore: boolean };
    counts?: MyListingsCounts;
  }>(`/properties/my/listings?${myListingsQuery(params)}`, { requiresAuth: true });

  return {
    properties: reply.properties.map(transformBackendProperty),
    total: reply.pagination.total,
    hasMore: reply.pagination.hasMore,
    counts: reply.counts,
  };
};
