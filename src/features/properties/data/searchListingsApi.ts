import { apiRequest } from '@/src/infrastructure/api';
import type { Property } from '@/src/shared/types';
import { listingFromSearchRow, type SearchListingRow } from '../domain/searchListingRow';

// Its own module (not propertyApi.ts): propertyApi is in the main entry, and only the lazy
// rentals and villas pages use this request, so it stays in their chunks.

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
