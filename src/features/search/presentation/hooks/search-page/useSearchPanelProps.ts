import { useCallback, useMemo } from 'react';
import type { useSearchPage } from '../useSearchPage';

type SearchPageState = ReturnType<typeof useSearchPage>;

/**
 * The props of the map and of the results column, memoized so the memoized
 * `PropertyList` does not re-render when nothing it shows has changed. The
 * map gets the same listings the list is drawn from, so a search never lists
 * homes over a map with no pins.
 */
export function useSearchPanelProps(s: SearchPageState, listMemory: {
  initialVisibleCount?: number;
  onVisibleCountChange: (count: number) => void;
}) {
  const { dispatch } = s;
  // Avoids handing dispatch to PropertyList.
  const onOpenAuthModal = useCallback(() => {
    dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } });
  }, [dispatch]);

  const mapProps = useMemo(() => ({
    properties: s.mapProperties,
    clusters: s.mapClusters,
    onMapMove: s.handleMapMove,
    userLocation: s.userLocation,
    onSaveSearch: s.handleSaveSearch,
    isSaving: s.isSaving,
    isAuthenticated: s.isAuthenticated,
    mapBounds: s.mapBounds,
    drawnBounds: s.drawnBounds,
    onDrawComplete: s.handleDrawComplete,
    isDrawing: s.isDrawing,
    onDrawStart: s.toggleDrawing,
    flyToTarget: s.flyToTarget,
    onFlyComplete: s.onFlyComplete,
    onRecenter: s.handleRecenterOnUser,
    onResetView: s.handleResetView,
    isMobile: s.isMobile,
    searchMode: s.searchMode,
    hoveredPropertyId: s.hoveredPropertyId,
  }), [
    s.mapProperties, s.mapClusters, s.handleMapMove, s.userLocation, s.handleSaveSearch, s.isSaving, s.isAuthenticated,
    s.mapBounds, s.drawnBounds, s.handleDrawComplete, s.isDrawing, s.toggleDrawing, s.flyToTarget,
    s.onFlyComplete, s.handleRecenterOnUser, s.handleResetView, s.isMobile, s.searchMode, s.hoveredPropertyId,
  ]);

  const { initialVisibleCount, onVisibleCountChange } = listMemory;
  const propertyListProps = useMemo(() => ({
    properties: s.listProperties,
    matchCount: s.matchCount,
    filters: s.filters,
    onFilterChange: s.handleFilterChange,
    onSearchClick: s.handleSearchClick,
    onResetFilters: s.handleResetFilters,
    onSortChange: s.handleSortChange,
    onSaveSearch: s.handleSaveSearch,
    isSaving: s.isSaving,
    isMobile: s.isMobile,
    showFilters: !s.isMobile,
    showList: true,
    searchMode: s.searchMode,
    onSearchModeChange: s.handleSearchModeChange,
    onApplyAiFilters: s.handleApplyAiFilters,
    isAreaDrawn: !!s.drawnBounds,
    aiChatHistory: s.aiChatHistory,
    onAiChatHistoryChange: s.handleAiChatHistoryChange,
    onDrawStart: s.toggleDrawing,
    isDrawing: s.isDrawing,
    isSearchingLocation: s.isSearchingLocation,
    onPropertyHover: s.setHoveredPropertyId,
    onSelectSuggestion: s.handleSelectSuggestion,
    fallbackLocation: s.fallbackLocation,
    isTextRelaxed: s.isTextRelaxed,
    outOfArea: s.outOfArea,
    isQueryUnmatched: s.isQueryUnmatched,
    // Passed directly so PropertyList does not subscribe to AppContext.
    isLoadingProperties: s.isLoadingProperties,
    isAuthenticated: s.isAuthenticated,
    onOpenAuthModal,
    initialVisibleCount,
    onVisibleCountChange,
  }), [
    s.listProperties, s.matchCount, s.filters, s.handleFilterChange, s.handleSearchClick, s.handleResetFilters, s.handleSortChange,
    s.handleSaveSearch, s.isSaving, s.isMobile, s.searchMode, s.handleSearchModeChange, s.handleApplyAiFilters,
    s.drawnBounds, s.aiChatHistory, s.handleAiChatHistoryChange, s.toggleDrawing, s.isDrawing, s.isSearchingLocation,
    s.setHoveredPropertyId, s.handleSelectSuggestion, s.fallbackLocation, s.isTextRelaxed, s.outOfArea,
    s.isQueryUnmatched, s.isLoadingProperties, s.isAuthenticated, onOpenAuthModal, initialVisibleCount, onVisibleCountChange,
  ]);

  return { mapProps, propertyListProps };
}
