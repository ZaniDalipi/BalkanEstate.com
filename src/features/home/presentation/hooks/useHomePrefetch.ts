import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

const PREFETCH_CACHE = { staleTime: 10 * 60 * 1000, gcTime: 30 * 60 * 1000 };

/**
 * Warms the below-the-fold sections' data once the page is idle (after LCP):
 * requestIdleCallback with a 3 s timeout, or 2 s where it is missing. Each
 * prefetch is the section's own query, so the cache holds what it expects.
 */
export function useHomePrefetch(): void {
  const queryClient = useQueryClient();
  useEffect(() => {
    let left = false;
    const prefetchAll = async () => {
      // Loaded here, not imported: the queries (and the agents, agencies and
      // news code behind them) stay out of the page's own chunk.
      const { featuredCityPoolQuery, newsQuery, testimonialsQuery, topAgenciesQuery, topAgentsQuery } = await import('../queries/homeQueries');
      if (left) return;
      void queryClient.prefetchQuery({ ...topAgentsQuery, ...PREFETCH_CACHE });
      void queryClient.prefetchQuery({ ...topAgenciesQuery, ...PREFETCH_CACHE });
      void queryClient.prefetchQuery({ ...featuredCityPoolQuery, ...PREFETCH_CACHE });
      void queryClient.prefetchQuery({ ...testimonialsQuery, ...PREFETCH_CACHE });
      void queryClient.prefetchQuery({ ...newsQuery, ...PREFETCH_CACHE });
    };
    const run = () => { void prefetchAll(); };
    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(run, { timeout: 3000 });
      return () => { left = true; cancelIdleCallback(id); };
    }
    const id = setTimeout(run, 2000);
    return () => { left = true; clearTimeout(id); };
  }, [queryClient]);
}
