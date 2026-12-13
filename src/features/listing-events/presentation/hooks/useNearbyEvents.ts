import { useQuery } from '@tanstack/react-query';
import { listingEventKeys } from '../../data/listingEventKeys';
import { transformBackendProperty } from '@/src/features/properties';
import { fetchNearbyEvents } from '../../data/eventFeedApi';
import type { NearbyEventListing } from '../../domain/nearbyRules';

/** Open houses and auctions near a (rounded) position; nothing until there is one. */
export function useNearbyEvents(position: { lat: number; lng: number } | null) {
  return useQuery({
    queryKey: listingEventKeys.nearby(position?.lat ?? 0, position?.lng ?? 0),
    queryFn: async (): Promise<NearbyEventListing[]> => {
      const rows = await fetchNearbyEvents(position as { lat: number; lng: number });
      return rows.map((raw) => ({ ...transformBackendProperty(raw), distanceKm: Number(raw.distanceKm) }));
    },
    enabled: position !== null,
    staleTime: 15 * 60 * 1000,
    retry: false,
  });
}
