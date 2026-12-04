import type { QueryClient } from '@tanstack/react-query';
import type { Property, SavedSearch } from '@/src/shared/types';
import { savedKeys } from '../../data/savedKeys';

/**
 * The saved homes and searches live in the query cache only. The session
 * (AppContext) loads them once per sign-in together with the rest of the
 * user's data and puts them here; nothing refetches them afterwards, so they
 * are kept until sign-out.
 */
const KEEP = { staleTime: Infinity, gcTime: Infinity } as const;

/** Puts the lists loaded at sign-in into the cache. */
export function seedSavedLists(
  queryClient: QueryClient,
  lists: { savedHomes: Property[]; savedSearches: SavedSearch[] },
): void {
  queryClient.setQueryDefaults(savedKeys.homes(), KEEP);
  queryClient.setQueryDefaults(savedKeys.searches(), KEEP);
  queryClient.setQueryData(savedKeys.homes(), lists.savedHomes);
  queryClient.setQueryData(savedKeys.searches(), lists.savedSearches);
}

/** Empties both lists and forgets the saved agents and agencies (sign-out, session expiry). */
export function clearSavedLists(queryClient: QueryClient): void {
  seedSavedLists(queryClient, { savedHomes: [], savedSearches: [] });
  queryClient.removeQueries({ queryKey: savedKeys.agents() });
  queryClient.removeQueries({ queryKey: savedKeys.agencies() });
}

export const updateSavedHomes = (queryClient: QueryClient, update: (homes: Property[]) => Property[]): void => {
  queryClient.setQueryData<Property[]>(savedKeys.homes(), old => update(old ?? []));
};

export const updateSavedSearches = (
  queryClient: QueryClient,
  update: (searches: SavedSearch[]) => SavedSearch[],
): void => {
  queryClient.setQueryData<SavedSearch[]>(savedKeys.searches(), old => update(old ?? []));
};
