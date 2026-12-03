/**
 * search: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { readRentHandoff } from './ai/rentHandoff';
export { frameSearchTarget } from './frameSearch';
export { useFeatureMatches } from './hooks/useFeatureMatches';
export { narrowToMapView } from './mapList';
export type { OutOfAreaKind } from './outOfArea';
export { default as ListCollapseTab } from './splitView/ListCollapseTab';
export { default as MapSearchDock } from './splitView/MapSearchDock';
export { readCollapsedPreference, SEARCH_LIST_PANEL_ID, splitListPanelClass, splitMapPanelClass } from './splitView/listCollapse';
export { useListCollapse } from './splitView/useListCollapse';
export { default as UniversalSearchBox } from './universal/UniversalSearchBox';
export { findPlace, searchPlaces } from './universal/places';
export { applyQueryToFilters } from './universal/queryToFilters';
export { rememberSearch } from './universal/recentSearches';
export type { Suggestion } from './universal/types';
export { useUniversalSearch } from './universal/useUniversalSearch';
