import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { adminKeys } from '../../data/adminKeys';
import { listArchivedListings, type ArchiveListParams } from '../../data/archivedListingsAdminApi';

/** A page of the listing archive for the current filters. */
export function useArchivedListings(params: ArchiveListParams) {
  return useQuery({
    queryKey: adminKeys.archivedListings(params),
    queryFn: () => listArchivedListings(params),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
