/** Admin archive of removed, sold and rented listings. */
import { apiRequest } from '@/src/infrastructure/api';
import type { ArchivedListingPage, ArchiveListParams } from '../domain/archivedListing';

export type { ArchiveReason, ArchiveDeletedBy, ArchivedListing, ArchivedListingPage, ArchiveListParams } from '../domain/archivedListing';

export function listArchivedListings(params: ArchiveListParams): Promise<ArchivedListingPage> {
  const q = new URLSearchParams({ page: String(params.page), limit: '20' });
  if (params.reason) q.set('reason', params.reason);
  if (params.deletedBy) q.set('deletedBy', params.deletedBy);
  if (params.search?.trim()) q.set('search', params.search.trim());
  return apiRequest<ArchivedListingPage>(`/admin/archived-listings?${q.toString()}`, { requiresAuth: true });
}
