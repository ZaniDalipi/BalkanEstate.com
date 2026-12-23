/**
 * saved: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { checkAgencyFavorite, getSavedSearches, toggleAgencyFavorite } from './data/savedApi';
export { savedKeys } from './data/savedKeys';
export { useSavedHomes, useIsSavedHome, useToggleSavedHome } from './presentation/hooks/useSavedHomes';
export { useSavedSearches, useAddSavedSearch } from './presentation/hooks/useSavedSearches';
export { seedSavedLists, clearSavedLists } from './presentation/hooks/savedCache';
export { loadSavedLists } from './presentation/api/savedLists';
export type { SavedLists } from './presentation/api/savedLists';
