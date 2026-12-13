import { useQuery } from '@tanstack/react-query';
import { listingEventKeys } from '../../data/listingEventKeys';
import { transformBackendProperty } from '@/src/features/properties';
import { fetchUpcomingAuctions } from '../../data/eventFeedApi';

/** How far ahead the home page looks for auctions (the API allows up to 90). */
export const HOME_AUCTION_DAYS = 60;

/** Auctions coming up, for the home page (empty is a fine answer). */
export function useUpcomingAuctions(country: string | undefined, limit = 8) {
  return useQuery({
    queryKey: listingEventKeys.auctions(country ?? 'any', limit, HOME_AUCTION_DAYS),
    queryFn: async () => (await fetchUpcomingAuctions(limit, country, HOME_AUCTION_DAYS)).map(transformBackendProperty),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}
