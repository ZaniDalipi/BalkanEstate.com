import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useRefreshing } from '@/src/shared/hooks/useRefreshing';
import { agencyKeys } from '../api/agencyKeys';
import { getAgencyListings } from '../api/agencyListingsApi';
import { listingsRequest, type ListingChoice } from '../domain/agencyListings';

/** One page of an agency's listings. Pages already seen come from the cache. */
export function useAgencyListings(agencyId: string, choice: ListingChoice) {
  const request = listingsRequest(choice);
  const query = useQuery({
    queryKey: agencyKeys.listings(agencyId, request),
    queryFn: ({ signal }) => getAgencyListings(agencyId, request, signal),
    enabled: !!agencyId,
    // Keeps the pager in place while the next page loads; the cards are placeholders.
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
  const refreshing = useRefreshing(request);

  return {
    listings: query.data?.listings ?? [],
    pagination: query.data?.pagination,
    /** Per status and kind, for this search. */
    counts: query.data?.counts,
    /** The page asked for is not on screen yet. */
    isLoading: query.isPending || query.isPlaceholderData || refreshing,
    isError: query.isError,
    retry: () => void query.refetch(),
  };
}
