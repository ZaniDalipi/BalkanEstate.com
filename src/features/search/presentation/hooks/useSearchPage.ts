import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import { useAddSavedSearch } from '@/src/features/saved';
import { useClosedProperties, useRealtimeProperties } from '@/src/features/properties';
import type L from 'leaflet';
import { initialFilters, type ChatMessage } from '@/types';
import { mergeById } from '@/utils/propertyUtils';
import { serializeBounds, type FlyTarget } from '../../domain/mapBounds';
import { useSearchViewport } from './search-page/useSearchViewport';
import { useMapHint } from './search-page/useMapHint';
import { useSearchBounds } from './search-page/useSearchBounds';
import { useFocusHandover } from './search-page/useFocusHandover';
import { useSearchUrlOnMount } from './search-page/useSearchUrlOnMount';
import { useCountryFly } from './search-page/useCountryFly';
import { useGeolocation } from './search-page/useGeolocation';
import { useSearchResults } from './search-page/useSearchResults';
import { useSearchFilters } from './search-page/useSearchFilters';
import { useDrawing } from './search-page/useDrawing';
import { useSearchBox } from './search-page/useSearchBox';
import { useSaveSearch } from './search-page/useSaveSearch';
import { useAiFilters } from './search-page/useAiFilters';
import { useSearchSeo } from './search-page/useSearchSeo';

type Toast = { show: boolean; message: string; type: 'success' | 'error' };

/**
 * The buy page's state: the search state kept in AppContext
 * (`searchPageState`), what is listed and drawn, and every handler the page
 * hands to its list, map and search box. Each concern is its own hook in
 * ./search-page; this composes them in the order their effects must run (a
 * position handed over by another page is taken before the URL is read).
 */
export function useSearchPage() {
    const { t } = useTranslation(['search', 'common']);
    const { state, dispatch, fetchProperties, updateSearchPageState } = useAppContext();
    const addSavedSearch = useAddSavedSearch();
    const { properties: availableProperties, isAuthenticated, isLoadingProperties: isLoadingAvailable, currentUser, searchPageState } = state;
    const { filters, activeFilters, mapBoundsJSON, drawnBoundsJSON, mobileView, searchMode, aiChatHistory, isAiChatModalOpen, isFiltersOpen, focusMapOnProperty } = searchPageState;

    // Sold homes are fetched only once the sold filter asks for them, then searched alongside the market.
    const wantsSold = (activeFilters.saleStatus ?? 'available') !== 'available';
    const { closedProperties: soldProperties, isLoadingClosed: isLoadingSold } = useClosedProperties(wantsSold, { listingType: 'sale' });
    const properties = useMemo(
        () => (wantsSold ? mergeById(availableProperties, soldProperties) : availableProperties),
        [wantsSold, availableProperties, soldProperties],
    );
    const isLoadingProperties = isLoadingAvailable || isLoadingSold;

    const [toast, setToast] = useState<Toast>({ show: false, message: '', type: 'success' });
    const showToast = useCallback((message: string, type: 'success' | 'error') => setToast({ show: true, message, type }), []);
    const [flyToTarget, setFlyToTarget] = useState<FlyTarget | null>(null);
    const onFlyComplete = useCallback(() => setFlyToTarget(null), []);
    const [hoveredPropertyId, setHoveredPropertyId] = useState<string | null>(null);
    /** Phone, after a reset: list every match until the map is moved. */
    const [showAllOnMobile, setShowAllOnMobile] = useState(false);
    /** A position handed over by another page: geolocation must not move the map away from it. */
    const skipGeolocationRef = useRef(false);
    /** A position handed over or remembered: the URL's place, resolved later, must not fly elsewhere. */
    const hasExplicitFocusRef = useRef(false);

    // Every realtime change to a listing reloads the list. Stable, so the socket is subscribed once.
    const reload = useCallback(() => { fetchProperties(); }, [fetchProperties]);
    useRealtimeProperties({ onPropertyCreated: reload, onPropertyUpdated: reload, onPropertyDeleted: reload });

    const { isMobile, isTablet } = useSearchViewport();
    const { showMapHint, setShowMapHint } = useMapHint(isMobile, mobileView);
    const { mapBounds, drawnBounds, mapCentre } = useSearchBounds(mapBoundsJSON, drawnBoundsJSON);
    const { showDrawHint, setShowDrawHint } = useFocusHandover({
        focusMapOnProperty, updateSearchPageState, setFlyToTarget, skipGeolocationRef, hasExplicitFocusRef,
    });

    // This page lists homes for sale only.
    const initialFetch = useRef(fetchProperties);
    useEffect(() => { initialFetch.current({ ...initialFilters, listingType: 'sale' }); }, []);
    useSearchUrlOnMount({ filters, updateSearchPageState, setFlyToTarget, hasExplicitFocusRef });
    useCountryFly(filters, setFlyToTarget);
    const { userLocation, handleRecenterOnUser } = useGeolocation(showToast, t, setFlyToTarget, skipGeolocationRef);

    const results = useSearchResults({
        properties, activeFilters, drawnBounds, mapBounds, showAll: isMobile && showAllOnMobile, isLoading: isLoadingProperties,
    });
    const filterActions = useSearchFilters({
        filters, activeFilters, isFiltersOpen, isMobile, updateSearchPageState, setFlyToTarget, setShowAllOnMobile,
    });
    const drawing = useDrawing(filters, updateSearchPageState, setShowDrawHint);
    const searchBox = useSearchBox({ filters, properties, updateSearchPageState, setFlyToTarget, setShowAllOnMobile });
    const openSignUp = useCallback(() => dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } }), [dispatch]);
    const save = useSaveSearch({ isAuthenticated, openSignUp, addSavedSearch, filters, drawnBounds, mapBounds, showToast });
    const handleApplyAiFilters = useAiFilters(updateSearchPageState, setFlyToTarget);
    const { seoTitle, seoDescription } = useSearchSeo(filters, t);

    // The map reports its bounds and centre; the list needs only the bounds.
    const handleMapMove: (bounds: L.LatLngBounds, centre: L.LatLng) => void = useCallback((newBounds: L.LatLngBounds) => {
        if (isMobile && isFiltersOpen) return;
        // Moving the map ends the phone's "show all": the list follows the map again.
        if (isMobile && showAllOnMobile) setShowAllOnMobile(false);
        updateSearchPageState({ mapBoundsJSON: serializeBounds(newBounds) });
    }, [isMobile, isFiltersOpen, showAllOnMobile, updateSearchPageState]);

    const handleResetView = useCallback(() => setFlyToTarget({ center: [42.5, 20.5], zoom: 6 }), []);
    const { handleSearch } = searchBox;
    const handleSearchClick = useCallback(() => handleSearch(), [handleSearch]);
    const handleSearchModeChange = useCallback((mode: 'manual' | 'ai') => updateSearchPageState({ searchMode: mode }), [updateSearchPageState]);
    const handleAiChatHistoryChange = useCallback(
        (history: ChatMessage[]) => updateSearchPageState({ aiChatHistory: history }),
        [updateSearchPageState],
    );

    return {
        t, state, dispatch, updateSearchPageState, properties, isAuthenticated, isLoadingProperties, currentUser,
        filters, activeFilters, mobileView, searchMode, aiChatHistory, isAiChatModalOpen, isFiltersOpen,
        isMobile, isTablet, toast, setToast, flyToTarget, hoveredPropertyId, setHoveredPropertyId,
        showMapHint, setShowMapHint, showDrawHint, setShowDrawHint, userLocation,
        mapBounds, mapCentre, drawnBounds,
        ...results, ...filterActions, ...drawing, ...searchBox, ...save,
        seoTitle, seoDescription,
        handleSearchClick, handleSearchModeChange, handleAiChatHistoryChange, handleMapMove,
        handleRecenterOnUser, handleResetView, handleApplyAiFilters, onFlyComplete,
    };
}
