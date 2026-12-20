// Query Client Configuration for TanStack Query
// Centralized configuration with optimal defaults

import { QueryClient, keepPreviousData } from '@tanstack/react-query';
import { shouldRetryMutation, shouldRetryQuery } from './retryPolicy';

/**
 * Creates a Query Client with production-ready defaults
 *
 * Configuration Strategy:
 * - Stale time: 30 seconds - Data considered fresh (fast refresh)
 * - Cache time: 10 minutes - Returning to a page shows its data, not a loader
 * - Retry: Smart retry based on error type
 * - Refetch: On window focus and reconnect
 * - Placeholder data: keep previous result while a new query key loads, so the
 *   UI never flashes back to a skeleton on filter/pagination/search/locale
 *   changes — content stays put and swaps in smoothly (no flicker).
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Keep showing the last successful data for a query while the next key
      // resolves. Only kicks in when there IS previous data (first load still
      // shows skeletons), so transitions feel seamless instead of jumpy.
      placeholderData: keepPreviousData,

      // How long data is considered fresh (no refetch)
      staleTime: 30 * 1000, // 30 seconds - fast refresh for all data

      // How long unused data stays in cache
      // 10 minutes. At 2 minutes, going back to a page after a short read
      // elsewhere found its data dropped and showed the loading state again —
      // one of the "refreshes" on mobile, where people move between screens
      // more slowly than on desktop.
      gcTime: 10 * 60 * 1000,

      // Retry network failures and 5xx only — never a 4xx, and above all
      // never a 429, which would spend more of the visitor's allowance.
      retry: shouldRetryQuery,

      // Exponential backoff
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),

      // Refetch when user returns to tab
      refetchOnWindowFocus: true,

      // Refetch when network reconnects
      refetchOnReconnect: true,

      // Don't refetch on mount if data is fresh
      refetchOnMount: true,
    },
    mutations: {
      // Retry mutations once on network failures and 5xx
      retry: shouldRetryMutation,
    },
  },
});
