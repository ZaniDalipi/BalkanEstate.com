import { useCallback, useMemo, useState } from 'react';
import type L from 'leaflet';
import { useAppContext } from '@/context/AppContext';
import type { Filters } from '@/types';
import { serializeBounds } from '../mapBounds';
import type { LocatePlace } from '../placeLookup';
import { useFilterActions } from './useFilterActions';
import { useFilterSheet } from './useFilterSheet';
import { useMapTarget } from './useMapTarget';
import { useMapView } from './useMapView';
import { usePlaceSearch } from './usePlaceSearch';
import { useSaveSearch } from './useSaveSearch';
import { useSearchResults } from './useSearchResults';
import { useSearchScreen } from './useSearchScreen';
import { useUrlFilters } from './useUrlFilters';
import { useUserLocation } from './useUserLocation';

interface Toast {
    show: boolean;
    message: string;
    type: 'success' | 'error';
}

interface Options {
    /** What the page shows when its link says nothing. A constant: a new object each render is a new search. */
    defaults: Filters;
    /** What a phone shows first. */
    opensOn: 'list' | 'map';
    /** Finds a typed place the gazetteer does not know; the geocoder unless given. */
    locate?: LocatePlace;
}

/**
 * A search page with a list and a map (rentals, villas): the buy page's
 * search, on what `defaults` says. The URL holds the filters.
 */
export function useListingsPage({ defaults, opensOn, locate }: Options) {
    const { state } = useAppContext();
    const { isMobile, isTablet } = useSearchScreen();
    // Sent here to see one home on the map: show the map.
    const [mobileView, setMobileView] = useState<'list' | 'map'>(() => (state.searchPageState.focusMapOnProperty ? 'map' : opensOn));
    const [isFiltersOpen, setIsFiltersOpen] = useState(false);
    const [toast, setToast] = useState<Toast>({ show: false, message: '', type: 'success' });
    const showToast = useCallback((message: string, type: Toast['type']) => setToast({ show: true, message, type }), []);
    const [isDrawing, setIsDrawing] = useState(false);
    const [hoveredPropertyId, setHoveredPropertyId] = useState<string | null>(null);
    const [mapBoundsJSON, setMapBoundsJSON] = useState<string | null>(null);
    const [drawnBoundsJSON, setDrawnBoundsJSON] = useState<string | null>(null);
    const clearDrawnArea = useCallback(() => setDrawnBoundsJSON(null), []);

    const { criteria, filters, applyFilters, typeText } = useUrlFilters(clearDrawnArea, defaults);
    const { flyToTarget, flyTo, onFlyComplete, hasExplicitFocus } = useMapTarget(criteria, locate);
    const { userLocation, handleRecenterOnUser } = useUserLocation({ flyTo, showToast, hasExplicitFocus, isQuiet: true });
    const { reportView: handleMapMove, ...view } = useMapView({ mapBoundsJSON, drawnBoundsJSON, setMapBoundsJSON, userLocation });
    const { mapBounds, drawnBounds, mapCentre } = view;

    const isMapShown = !(isMobile || isTablet) || mobileView === 'map';
    const { isError, retry, ...results } = useSearchResults(criteria, { ...view, isMapShown, showAll: false }, true);

    const search = useCallback((next: Filters) => {
        applyFilters(next);
        clearDrawnArea();
    }, [applyFilters, clearDrawnArea]);
    const { isSearchingLocation, handleSearch, handleSelectSuggestion } = usePlaceSearch({ filters, search, flyTo, defaults, locate });
    const { handleFilterChange, handleFiltersPatch, handleSortChange, resetFilters } = useFilterActions({
        filters, applyFilters, typeText, flyTo, clearDrawnArea, defaults, onCountryChosen: clearDrawnArea,
    });
    // An area is saved for the market being looked at.
    const areaDefaults = useMemo(() => ({ ...defaults, listingType: filters.listingType }), [defaults, filters.listingType]);
    const { isSaving, handleSaveSearchArea } = useSaveSearch({ filters, mapBounds, drawnBounds, defaults: areaDefaults, showToast });

    // The phone sheet edits a draft; nothing is searched until it is applied.
    const { localFilters, setLocalFilters, handleLocalFilterChange } = useFilterSheet(isFiltersOpen, filters);
    const applySheet = useCallback(() => {
        search(localFilters);
        setIsFiltersOpen(false);
    }, [search, localFilters]);
    const handleResetFilters = useCallback(() => {
        resetFilters();
        setLocalFilters(defaults);
    }, [resetFilters, setLocalFilters, defaults]);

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
        criteria, filters, applyFilters, clearDrawnArea, ...results, isError, retry,
        isMobile, isTablet, mobileView, setMobileView, toast, setToast,
        isFiltersOpen, setIsFiltersOpen, localFilters, handleLocalFilterChange, applySheet,
        flyTo, flyToTarget, onFlyComplete, isDrawing, toggleDrawing, handleDrawComplete, handleMapMove, handleResetView,
        userLocation, handleRecenterOnUser, mapBounds, mapCentre, drawnBounds, hoveredPropertyId, setHoveredPropertyId,
        isSearchingLocation, handleSearch, handleSelectSuggestion,
        handleFilterChange, handleFiltersPatch, handleSortChange, handleResetFilters, isSaving, handleSaveSearchArea,
    };
}
