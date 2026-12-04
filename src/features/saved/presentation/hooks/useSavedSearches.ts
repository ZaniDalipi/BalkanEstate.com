import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { SavedSearch } from '@/src/shared/types';
import { savedKeys } from '../../data/savedKeys';
import { addSavedSearch, getSavedSearches, updateSavedSearchAccessTime } from '../../data/savedApi';
import { markedSeen, replacedSearch, withSearch, withoutSearch } from '../../domain/savedSearches';
import { updateSavedSearches } from './savedCache';

const NONE: SavedSearch[] = [];

/** The signed-in user's saved searches (empty when signed out). Seeded at sign-in. */
export function useSavedSearches(): SavedSearch[] {
  return useQuery({
    queryKey: savedKeys.searches(),
    queryFn: getSavedSearches,
    enabled: false,
    staleTime: Infinity,
    gcTime: Infinity,
  }).data ?? NONE;
}

/** Saves a search on the server, then lists the server's copy first. */
export function useAddSavedSearch(): (search: SavedSearch) => Promise<void> {
  const queryClient = useQueryClient();
  return useCallback(async (search: SavedSearch) => {
    const saved = await addSavedSearch(search);
    updateSavedSearches(queryClient, searches => withSearch(searches, saved));
  }, [queryClient]);
}

/** Records that a search was opened (and which homes it showed), on the server and here. */
export function useMarkSavedSearchSeen(): (searchId: string, seenPropertyIds?: string[]) => Promise<void> {
  const queryClient = useQueryClient();
  return useCallback(async (searchId: string, seenPropertyIds?: string[]) => {
    await updateSavedSearchAccessTime(searchId, seenPropertyIds);
    updateSavedSearches(queryClient, searches => markedSeen(searches, searchId, seenPropertyIds, Date.now()));
  }, [queryClient]);
}

/** Changes to the listed searches after the server has taken them (or local-only, like the example). */
export function useSavedSearchesCache() {
  const queryClient = useQueryClient();
  return useMemo(() => ({
    add: (search: SavedSearch) => updateSavedSearches(queryClient, s => withSearch(s, search)),
    replace: (search: SavedSearch) => updateSavedSearches(queryClient, s => replacedSearch(s, search)),
    remove: (id: string) => updateSavedSearches(queryClient, s => withoutSearch(s, id)),
    clear: () => updateSavedSearches(queryClient, () => []),
  }), [queryClient]);
}
