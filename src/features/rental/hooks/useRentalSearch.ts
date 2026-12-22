import { useCallback, useState } from 'react';
import type L from 'leaflet';
import { useAppContext } from '@/context/AppContext';
import {
    RENT_DEFAULTS, serializeBounds, useFilterActions, useFilterSheet, useMapTarget, useMapView, usePlaceSearch,
    useSaveSearch, useSearchResults, useSearchScreen, useUrlFilters, useUserLocation,
} from '@/src/features/search/search.page';
import type { Filters } from '@/types';

interface Toast {
    show: boolean;
    message: string;
    type: 'success' | 'error';
}

/** The rent page: the buy page's search, on homes to rent. The URL holds the filters. */
export function useRentalSearch() {
    const { state } = useAppContext();
    const { isMobile, isTablet } = useSearchScreen();
    // Phones open on the map (e.g. when navigating in from the sidebar).
    const [mobileView, setMobileView] = useState<'list' | 'map'>('map');
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);
    const [toast, setToast] = useState<Toast>({ show: false, message: '', type: 'success' });
    const showToast = useCallback((message: string, type: Toast['type']) => setToast({ show: true, message, type }), []);
    const [isDrawing, setIsDrawing] = useState(false);
    const [hoveredPropertyId, setHoveredPropertyId] = useState<string | null>(null);
    const [mapBoundsJSON, setMapBoundsJSON] = useState<string | null>(null);
    const [drawnBoundsJSON, setDrawnBoundsJSON] = useState<string | null>(null);
    const clearDrawnArea = useCallback(() => setDrawnBoundsJSON(null), []);

    const { criteria, filters, applyFilters, typeText } = useUrlFilters(clearDrawnArea, RENT_DEFAULTS);
    const { flyToTarget, flyTo, onFlyComplete, hasExplicitFocus } = useMapTarget(criteria);
    const { userLocation, handleRecenterOnUser } = useUserLocation({ flyTo, showToast, hasExplicitFocus, isQuiet: true });
    const { reportView: handleMapMove, ...view } = useMapView({ mapBoundsJSON, drawnBoundsJSON, setMapBoundsJSON, userLocation });
    const { mapBounds, drawnBounds, mapCentre } = view;

    const isMapShown = !(isMobile || isTablet) || mobileView === 'map';
    const { isError, retry, ...results } = useSearchResults(criteria, { ...view, isMapShown, showAll: false }, true);

    const search = useCallback((next: Filters) => {
        applyFilters(next);
        clearDrawnArea();
    }, [applyFilters, clearDrawnArea]);
    const { isSearchingLocation, handleSearch, handleSelectSuggestion } = usePlaceSearch({ filters, search, flyTo });
    const { handleFilterChange, handleFiltersPatch, handleSortChange, resetFilters } = useFilterActions({
        filters, applyFilters, typeText, flyTo, clearDrawnArea, defaults: RENT_DEFAULTS, onCountryChosen: clearDrawnArea,
    });
    const { isSaving, handleSaveSearchArea } = useSaveSearch({ filters, mapBounds, drawnBounds, defaults: RENT_DEFAULTS, showToast });

    // The phone sheet edits a draft; nothing is searched until it is applied.
    const { localFilters, setLocalFilters, handleLocalFilterChange } = useFilterSheet(isFiltersOpen, filters);
    const applySheet = useCallback(() => {
        search(localFilters);
        setIsFiltersOpen(false);
    }, [search, localFilters]);
    const handleResetFilters = useCallback(() => {
        resetFilters();
        setLocalFilters(RENT_DEFAULTS);
    }, [resetFilters, setLocalFilters]);

    /** Starting a new area replaces the old one; cancelling clears it too. */
    const toggleDrawing = useCallback(() => {
        clearDrawnArea();
        setIsDrawing((drawing) => !drawing);
    }, [clearDrawnArea]);
    const handleDrawComplete = useCallback((bounds: L.LatLngBounds | null) => {
        setDrawnBoundsJSON(bounds ? serializeBounds(bounds) : null);
        // The area does the searching from here on.
        if (bounds) applyFilters({ ...filters, query: '' });
        setIsDrawing(false);
    }, [filters, applyFilters]);
    const handleResetView = useCallback(() => flyTo({ center: [42.5, 20.5], zoom: 6 }), [flyTo]);

    return {
        isAuthenticated: state.isAuthenticated, currentUser: state.currentUser,
        criteria, filters, ...results, isError, retry,
        isMobile, isTablet, mobileView, setMobileView, toast, setToast,
        isFiltersOpen, setIsFiltersOpen, localFilters, handleLocalFilterChange, applySheet,
        flyToTarget, onFlyComplete, isDrawing, toggleDrawing, handleDrawComplete, handleMapMove, handleResetView,
        userLocation, handleRecenterOnUser, mapBounds, mapCentre, drawnBounds, hoveredPropertyId, setHoveredPropertyId,
        isSearchingLocation, handleSearch, handleSelectSuggestion,
        handleFilterChange, handleFiltersPatch, handleSortChange, handleResetFilters, isSaving, handleSaveSearchArea,
    };
}
