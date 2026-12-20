/**
 * search: public API. Code outside this feature imports only from here or from a
 * `*.page.ts` / `*.lazy.ts` entry (lazily loaded pages and components).
 * Re-exports only: no code with side effects (the build treats this file as
 * side-effect free, so unused re-exports stay out of importers' bundles).
 */
export { readRentHandoff } from './domain/rentHandoff';
export { frameSearchTarget } from './domain/frameSearch';
export { useFeatureMatches } from './presentation/hooks/useFeatureMatches';
export { narrowToMapView } from './domain/mapList';
export type { OutOfAreaKind } from './domain/outOfArea';
export { default as ListCollapseTab } from './presentation/components/splitView/ListCollapseTab';
export { default as MapSearchDock } from './presentation/components/splitView/MapSearchDock';
export { default as QuickFilterBar } from './presentation/components/quickFilters/QuickFilterBar';
export { SALE_QUICK_TYPES, RENTAL_QUICK_TYPES } from './domain/quickFilters/quickFilterTypes';
export { readCollapsedPreference, SEARCH_LIST_PANEL_ID, splitListPanelClass, splitMapPanelClass } from '@/src/shared/search/listCollapse';
export { useListCollapse } from './presentation/components/splitView/useListCollapse';
export { default as UniversalSearchBox } from './presentation/components/universal/UniversalSearchBox';
export { findPlace, searchPlaces } from './domain/places';
export { applyQueryToFilters } from './domain/queryToFilters';
export { rememberSearch } from './data/recentSearches';
export type { Suggestion } from './domain/suggestion';
export { useUniversalSearch } from './presentation/components/universal/useUniversalSearch';
export { useListingSearchCore, REGION_VIEW } from './presentation/hooks/listing-search/useListingSearchCore';
export { useListingFilters } from './presentation/hooks/listing-search/useListingFilters';
export { useLoadedListings } from './presentation/hooks/listing-search/useLoadedListings';
export { useListingSaveSearch } from './presentation/hooks/listing-search/useListingSaveSearch';
export type { FlyTarget } from './domain/mapBounds';
export { useListPages, LIST_PAGE_SIZE } from './presentation/hooks/listing-page/useListPages';
export { useFilterShimmer } from './presentation/hooks/listing-page/useFilterShimmer';
export { useListChromeFold } from './presentation/hooks/listing-page/useListChromeFold';
export { useSplitPanels } from './presentation/hooks/listing-page/useSplitPanels';
