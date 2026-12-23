import { apiRequest, tokenService } from '@/src/infrastructure/api';
import type { MapCluster } from '@/src/shared/geo/mapCluster';
import type { Filters, Property } from '@/src/shared/types';
import { transformBackendProperty } from '../domain/propertyFromRecord';
import type { PropertyRecord } from '../domain/propertyRecord';
import { mapClustersQuery, myListingsQuery, propertyListQuery, type ExtraParams, type PropertyListOptions } from '../domain/propertyQuery';
import type { MyListingsCounts, MyListingsFilters, MyListingsPage } from '../domain/myListings';

interface ListReply {
  properties: PropertyRecord[];
  pagination?: unknown;
}

/** Homes on the market (or sold / rented), filtered on the server. */
export const getProperties = async (
  filters?: Filters,
  options?: PropertyListOptions & { signal?: AbortSignal },
): Promise<Property[]> => {
  const reply = await apiRequest<ListReply>(`/properties?${propertyListQuery(filters, options)}`, { signal: options?.signal });
  return reply.properties.map(transformBackendProperty);
};

export interface MapClustersAnswer {
  /** Every match in the area, drawn as a pin or counted in a cluster. */
  total: number;
  clusters: MapCluster[];
  /** Matches with a pin of their own: promoted, or alone in their spot. */
  listings: Property[];
}

/** Counts per spot for a map view with too many matches to draw one by one. */
export const getMapClusters = async (
  filters: Filters,
  options: { extra?: ExtraParams; signal?: AbortSignal } = {},
): Promise<MapClustersAnswer> => {
  const answer = await apiRequest<{ total: number; clusters: MapCluster[]; listings: PropertyRecord[] }>(
    `/properties/map-clusters?${mapClustersQuery(filters, options.extra)}`,
    { signal: options.signal },
  );
  return { ...answer, listings: answer.listings.map(transformBackendProperty) };
};

export const getProperty = async (id: string): Promise<Property> => {
  // Sellers see their own drafts and listings awaiting review.
  const reply = await apiRequest<{ property: PropertyRecord }>(`/properties/${id}`, { requiresAuth: tokenService.isSignedIn() });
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
