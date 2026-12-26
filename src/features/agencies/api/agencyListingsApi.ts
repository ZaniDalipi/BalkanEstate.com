import { getMapClusters, getProperties, transformBackendProperty } from '@/src/features/properties/api';
import type { SearchArea } from '@/src/features/search/domain/databaseSearch';
import { apiRequest } from '@/src/shared/api';
import type { MapCluster } from '@/src/shared/geo/mapCluster';
import type { AgencyListingCounts } from '@/src/shared/types/agency.types';
import type { Property } from '@/types';

export interface AgencyListingsPage {
  listings: Property[];
  /** How many match the search in every status and kind. */
  counts: AgencyListingCounts;
  pagination: { page: number; limit: number; total: number; pages: number };
}

/** One page of an agency's listings; `request` is from `listingsRequest`. */
export async function getAgencyListings(agencyId: string, request: string, signal?: AbortSignal): Promise<AgencyListingsPage> {
  const answer = await apiRequest<Omit<AgencyListingsPage, 'listings'> & { properties: unknown[] }>(
    `/agencies/${agencyId}/listings?${request}`,
    { signal },
  );
  return { listings: answer.properties.map(transformBackendProperty), counts: answer.counts, pagination: answer.pagination };
}

export interface AgencyMapView {
  /** Listings standing close together, counted by the server. */
  clusters: MapCluster[];
  /** Listings with a pin of their own. */
  pins: Property[];
}

/** From one step closer every listing is drawn by itself, so homes on one spot can be told apart. */
const MAX_CLUSTER_ZOOM = 15;
const MAX_PINS = 200;

/** What the agency's map draws for a view: counts from afar, pins from close by. */
export async function getAgencyMap(agencyId: string, area: SearchArea, zoom: number, signal?: AbortSignal): Promise<AgencyMapView> {
  const edges = Object.fromEntries(Object.entries(area).map(([edge, value]) => [edge, String(value)]));
  const extra = { agencyId, saleStatus: 'all', ...edges };
  if (zoom > MAX_CLUSTER_ZOOM) {
    return { clusters: [], pins: await getProperties(undefined, { limit: MAX_PINS, extra: { ...extra, count: 'false' }, signal }) };
  }
  const { clusters, listings } = await getMapClusters(undefined, { extra: { ...extra, zoom: String(zoom) }, signal });
  return { clusters, pins: listings };
}
