import { useQuery } from '@tanstack/react-query';
import { listingEventKeys } from '@/src/shared/query/queryKeys';
import { fetchApproximateLocation } from '../api/visitorLocationApi';

/** Roughly where the visitor is (IP lookup); asked once per visit, only when `enabled`. */
export function useApproximateLocation(enabled: boolean) {
  return useQuery({
    queryKey: listingEventKeys.approximateLocation(),
    queryFn: fetchApproximateLocation,
    enabled,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
  });
}
