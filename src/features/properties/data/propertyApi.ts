import { apiRequest } from '@/src/infrastructure/api';
import type { Filters, Property } from '@/src/shared/types';
import { transformBackendProperty } from '../domain/propertyFromRecord';
import type { PropertyRecord } from '../domain/propertyRecord';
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
