import { useQuery } from '@tanstack/react-query';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { SUPPORTED_LANGUAGES } from '@/src/i18n/config';
import { homeKeys } from '../../../data/homeKeys';
import { getPlatformCounts } from '../../../data/platformStatsApi';

/** Counted from the app's own lists, so the stats can never drift from what the site supports. */
const COUNTRY_COUNT = Object.keys(BALKAN_COUNTRIES).length;
const LANGUAGE_COUNT = SUPPORTED_LANGUAGES.length;

export interface PlatformStats {
  properties: number;
  countries: number;
  agents: number;
  languages: number;
}

/** The hero's live counts (listings, agents) and the fixed ones (countries, languages). */
export function usePlatformStats() {
  return useQuery<PlatformStats>({
    queryKey: homeKeys.platformStats(),
    queryFn: async () => {
      const { properties, agents } = await getPlatformCounts();
      return { properties, countries: COUNTRY_COUNT, agents, languages: LANGUAGE_COUNT };
    },
    staleTime: 15 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 1,
  }).data;
}
