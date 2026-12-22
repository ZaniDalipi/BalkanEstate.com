import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type L from 'leaflet';
import { useAppContext } from '@/context/AppContext';
import { initialFilters, type ChatMessage, type Filters } from '@/types';
import { parseBounds, serializeBounds } from '../mapBounds';
import { useAiFilters } from './useAiFilters';
import { useFilterActions } from './useFilterActions';
import { useFilterSheet } from './useFilterSheet';
import { useMapHint } from './useMapHint';
import { useMapTarget } from './useMapTarget';
import { usePlaceSearch } from './usePlaceSearch';
import { useSaveSearch } from './useSaveSearch';
import { useSearchFilters } from './useSearchFilters';
import { useSearchResults } from './useSearchResults';
import { useSearchScreen } from './useSearchScreen';
import { useSearchSeo } from './useSearchSeo';
import { useUserLocation } from './useUserLocation';

interface Toast {
    show: boolean;
    message: string;
    type: 'success' | 'error';
}

/** The buy page, put together: each hook below owns one job, this only connects them. */
export function useSearchPage() {
    const { t } = useTranslation(['search', 'common']);
    const { state, dispatch, updateSearchPageState } = useAppContext();
    const { mapBoundsJSON, drawnBoundsJSON, mobileView, searchMode, aiChatHistory, isAiChatModalOpen, isFiltersOpen, searchBoxText } = state.searchPageState;

    const { isMobile, isTablet } = useSearchScreen();
    const [toast, setToast] = useState<Toast>({ show: false, message: '', type: 'success' });
    const showToast = useCallback((message: string, type: Toast['type']) => setToast({ show: true, message, type }), []);
    const [isDrawing, setIsDrawing] = useState(false);
    const [showAll, setShowAll] = useState(false);
    const [hoveredPropertyId, setHoveredPropertyId] = useState<string | null>(null);
    const [showMapHint, setShowMapHint] = useMapHint(isMobile && mobileView === 'list');
    const searchWrapperRef = useRef<HTMLDivElement>(null);

    const clearDrawnArea = useCallback(() => updateSearchPageState({ drawnBoundsJSON: null }), [updateSearchPageState]);
    const { criteria, filters, isReady, applyFilters, typeText, showText } = useSearchFilters(clearDrawnArea);
    const { flyToTarget, flyTo, onFlyComplete, hasExplicitFocus, showDrawHint, setShowDrawHint } = useMapTarget(criteria);
    const { userLocation, handleRecenterOnUser } = useUserLocation({ flyTo, showToast, hasExplicitFocus });

    // A city page names its place in the box; the drawn area does the searching.
    useEffect(() => {
        if (!searchBoxText || !isReady) return;
        showText(searchBoxText);
        updateSearchPageState({ searchBoxText: null });
    }, [searchBoxText, isReady, showText, updateSearchPageState]);

    const mapBounds = useMemo(() => parseBounds(mapBoundsJSON), [mapBoundsJSON]);
    const drawnBounds = useMemo(() => parseBounds(drawnBoundsJSON), [drawnBoundsJSON]);
    /** Breaks ties between same-named places: the "Bar" on screen, not one four countries away. */
    const mapCentre = useMemo(() => {
        const centre = mapBounds?.getCenter();
        return centre ? { lat: centre.lat, lng: centre.lng } : null;
    }, [mapBounds]);

    const { isLoading: isLoadingProperties, isError: isSearchError, retry: retrySearch, ...results } = useSearchResults(
        criteria,
        { mapBoundsJSON, mapBounds, drawnBounds, isMapShown: !(isMobile || isTablet) || mobileView === 'map', showAll: isMobile && showAll },
        isReady,
    );

    const search = useCallback((next: Filters) => {
        applyFilters(next);
        clearDrawnArea();
        setShowAll(false);
    }, [applyFilters, clearDrawnArea]);
    const { isSearchingLocation, handleSearch, handleSelectSuggestion } = usePlaceSearch({ filters, search, flyTo });
    const { handleFilterChange, handleFiltersPatch, handleSortChange, resetFilters } = useFilterActions({ filters, applyFilters, typeText, flyTo });
    const { localFilters, setLocalFilters, handleLocalFilterChange } = useFilterSheet(isFiltersOpen, filters);
    const { isSaving, handleSaveSearch, handleSaveSearchArea, handleSaveSearchFilters } = useSaveSearch({ filters, mapBounds, drawnBounds, showToast });
    const handleApplyAiFilters = useAiFilters({ applyFilters, flyTo });
    const { seoTitle, seoDescription } = useSearchSeo(filters);

    const handleResetFilters = useCallback(() => {
        resetFilters();
        setLocalFilters(initialFilters);
        if (!isMobile) return;
        setShowAll(true);
        updateSearchPageState({ isFiltersOpen: false });
    }, [resetFilters, setLocalFilters, isMobile, updateSearchPageState]);

    const handleApplyFiltersFromModal = useCallback(() => {
        search(localFilters);
        updateSearchPageState({ isFiltersOpen: false });
    }, [search, localFilters, updateSearchPageState]);

    /** Starting a new area replaces the old one; cancelling clears it too. */
    const toggleDrawing = useCallback(() => {
        clearDrawnArea();
        setIsDrawing((drawing) => !drawing);
        setShowDrawHint(false);
    }, [clearDrawnArea, setShowDrawHint]);

    /** A drawn area searches by itself: the typed place stays in the box but is not searched for. */
    const handleDrawComplete = useCallback((bounds: L.LatLngBounds | null) => {
        applyFilters({ ...filters, query: '' }, filters.query);
        updateSearchPageState({ drawnBoundsJSON: bounds ? serializeBounds(bounds) : null });
        setIsDrawing(false);
    }, [filters, applyFilters, updateSearchPageState]);

    const handleMapMove = useCallback((bounds: L.LatLngBounds) => {
        if (isMobile && isFiltersOpen) return;
        setShowAll(false);
        updateSearchPageState({ mapBoundsJSON: serializeBounds(bounds) });
    }, [isMobile, isFiltersOpen, updateSearchPageState]);

    const handleResetView = useCallback(() => flyTo({ center: [42.5, 20.5], zoom: 6 }), [flyTo]);
    const handleSearchClick = useCallback(() => handleSearch(), [handleSearch]);
    const handleSearchModeChange = useCallback((mode: 'manual' | 'ai') => updateSearchPageState({ searchMode: mode }), [updateSearchPageState]);
    const handleAiChatHistoryChange = useCallback((history: ChatMessage[]) => updateSearchPageState({ aiChatHistory: history }), [updateSearchPageState]);

    return {
        t, dispatch, updateSearchPageState,
        isAuthenticated: state.isAuthenticated, currentUser: state.currentUser,
        filters, mobileView, searchMode, aiChatHistory, isAiChatModalOpen, isFiltersOpen,
        isMobile, isTablet, toast, setToast, isSaving, isDrawing, flyToTarget, localFilters, searchWrapperRef,
        isSearchingLocation, hoveredPropertyId, setHoveredPropertyId, showMapHint, setShowMapHint, showDrawHint, setShowDrawHint,
        mapBounds, mapCentre, drawnBounds, userLocation, seoTitle, seoDescription,
        ...results, isLoadingProperties, isSearchError, retrySearch,
        handleSelectSuggestion, toggleDrawing, handleDrawComplete, handleFilterChange, handleFiltersPatch, handleSearch,
        handleLocalFilterChange, handleResetFilters, handleSortChange, handleSaveSearch, handleSaveSearchArea,
        handleSaveSearchFilters, handleSearchClick, handleSearchModeChange, handleAiChatHistoryChange, handleMapMove,
        handleRecenterOnUser, handleResetView, handleApplyAiFilters, handleApplyFiltersFromModal, onFlyComplete,
    };
}
