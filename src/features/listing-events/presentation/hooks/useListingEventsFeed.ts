import { useQuery } from '@tanstack/react-query';
import { transformBackendProperty } from '@/src/features/properties';
import { listingEventKeys } from '../../data/listingEventKeys';
import { fetchOpenHousesThisWeek } from '../../data/eventFeedApi';
import { thisWeekRange } from '../../domain/thisWeekRange';
import { openHousesThisWeek } from '../../domain/weekOpenHouses';

/**
 * Open houses this week for the home page (empty is a fine answer). The key
 * carries the week's end, so a new week fetches a new list.
 */
export function useOpenHousesThisWeek(country: string | undefined, limit = 8) {
  const weekEnd = thisWeekRange(new Date()).to.toISOString();
  return useQuery({
    queryKey: listingEventKeys.feed(country ?? 'any', limit, weekEnd),
    queryFn: async () => openHousesThisWeek((await fetchOpenHousesThisWeek(limit, country, new Date())).map(transformBackendProperty), new Date()),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}
