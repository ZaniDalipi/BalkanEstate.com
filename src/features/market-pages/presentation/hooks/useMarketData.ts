import { useQuery } from '@tanstack/react-query';
import { marketPageKeys } from '../../data/marketPageKeys';
import { fetchMarketHub, fetchMarketPage, fetchPriceTable } from '../../data/marketPagesApi';
import { shouldRetry } from '../../data/marketApiResult';
import type { MarketDeal } from '../../domain/marketTypes';

/** Listings change through the day; a few minutes is fresh enough for a landing page. */
const STALE_MS = 5 * 60 * 1000;

export function useMarketHub(deal: MarketDeal) {
  return useQuery({
    queryKey: marketPageKeys.hub(deal),
    queryFn: () => fetchMarketHub(deal),
    staleTime: STALE_MS,
    retry: shouldRetry,
  });
}

/** One country or city page. "No such place" comes back as data, not as an error. */
export function useMarketPage(deal: MarketDeal, country: string, city?: string) {
  return useQuery({
    queryKey: marketPageKeys.page(deal, country, city),
    queryFn: () => fetchMarketPage(deal, country, city),
    staleTime: STALE_MS,
    retry: shouldRetry,
  });
}

/** The price table: recomputed hourly on the server, so it is fresh for a long while here. */
export function usePriceTable({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    enabled,
    queryKey: marketPageKeys.prices(),
    queryFn: fetchPriceTable,
    staleTime: 30 * 60 * 1000,
    retry: shouldRetry,
  });
}
