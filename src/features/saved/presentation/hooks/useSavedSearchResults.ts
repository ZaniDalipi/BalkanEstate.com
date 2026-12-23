import { useQuery } from '@tanstack/react-query';
import { transformBackendProperty, type PropertyRecord } from '@/src/features/properties';
import { getSavedSearchCounts, getSavedSearchListings } from '../../data/savedApi';
import { savedKeys } from '../../data/savedKeys';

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
    queryFn: async ({ signal }) => {
      const { properties, total } = await getSavedSearchListings(searchId, signal);
      return { listings: (properties as PropertyRecord[]).map(transformBackendProperty), total };
    },
    staleTime: 60 * 1000,
    retry: 1,
  });
}
