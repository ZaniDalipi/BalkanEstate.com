import { useQuery } from '@tanstack/react-query';
import { getSavedSearchCounts, getSavedSearchListings, savedKeys } from '../api';

/** How many listings each saved search finds, by search id. */
export function useSavedSearchCounts(searchIds: readonly string[]) {
  const query = useQuery({
    queryKey: savedKeys.searchCounts(searchIds),
    queryFn: async ({ signal }) => new Map((await getSavedSearchCounts(signal)).map((counts) => [counts.id, counts])),
    enabled: searchIds.length > 0,
    staleTime: 60 * 1000,
  });
  return { counts: query.data, isLoading: query.isPending };
}

/** The listings one saved search finds, once it is opened. */
export function useSavedSearchListings(searchId: string) {
  return useQuery({
    queryKey: savedKeys.searchListings(searchId),
    queryFn: ({ signal }) => getSavedSearchListings(searchId, signal),
    staleTime: 60 * 1000,
    retry: 1,
  });
}
