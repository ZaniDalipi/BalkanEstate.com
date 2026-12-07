import { useQuery } from '@tanstack/react-query';
import { listingEventKeys } from '@/src/shared/query/queryKeys';
import { fetchNearbyEvents } from '../api/eventFeedApi';

/** Open houses and auctions near a (rounded) position; nothing until there is one. */
export function useNearbyEvents(position: { lat: number; lng: number } | null) {
  return useQuery({
    queryKey: listingEventKeys.nearby(position?.lat ?? 0, position?.lng ?? 0),
    queryFn: () => fetchNearbyEvents(position as { lat: number; lng: number }),
    enabled: position !== null,
    staleTime: 15 * 60 * 1000,
    retry: false,
  });
}
