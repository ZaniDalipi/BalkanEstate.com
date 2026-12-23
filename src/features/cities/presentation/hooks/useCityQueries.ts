/**
 * The city market data queries.
 */

import { useQuery } from '@tanstack/react-query';
import { getFeaturedCities, getCitiesByCountry, getCityMarketData } from '../../data/cityApi';
import { cityKeys } from '../../data/cityKeys';

/** How many cities the explore page lists. */
export const EXPLORE_CITIES_LIMIT = 100;

/**
 * The explore page's city list. A failed load is shown at once with a retry
 * button (no automatic retries), as the page did before it used a query.
 */
export function useExploreCities() {
  return useQuery({
    queryKey: cityKeys.featured(EXPLORE_CITIES_LIMIT),
    queryFn: () => getFeaturedCities(EXPLORE_CITIES_LIMIT),
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: false,
  });
}

export function useCitiesByCountry(country: string | undefined) {
  return useQuery({
    queryKey: cityKeys.byCountry(country ?? ''),
    queryFn: () => getCitiesByCountry(country as string),
    enabled: !!country,
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

/** Detailed market data for one city. */
export function useCityMarketData(city: string | undefined, country: string | undefined) {
  return useQuery({
    queryKey: cityKeys.marketData(city ?? '', country ?? ''),
    queryFn: () => getCityMarketData(city as string, country as string),
    enabled: !!city && !!country,
    staleTime: 10 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    refetchOnWindowFocus: true,
  });
}
