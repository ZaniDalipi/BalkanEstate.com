import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { readMapView } from '@/src/features/map';
import { useAppContext } from '@/context/AppContext';
import { useAddSavedSearch } from '@/src/features/saved';
import { generateSearchName, generateSearchNameFromCoords } from '@/services/geminiService';
import { initialFilters, type Filters } from '@/types';
import { mergeById } from '@/utils/propertyUtils';
import { applyFilterPatch } from '@/utils/bedroomFilter';
import { useListingFilters, useListingSearchCore, useLoadedListings, useListingSaveSearch, REGION_VIEW } from '@/src/features/search';
import { getSearchListings, useRealtimeProperties, useClosedProperties } from '@/src/features/properties';
import {
    VILLA_DEFAULTS, initialVillaFilters, villaFilterPatch, isVillaFormSearchActive, readVillaDeepLink, villaListLocks, villaSaveFilters,
    type VillaDeepLink, type VillaListingMode,
} from '../../domain/villaSearch';
import { useVillaSearchBox } from './useVillaSearchBox';

/** Saved searches are named by the AI service. */
const SEARCH_NAMER = { fromFilters: generateSearchName, fromCoords: generateSearchNameFromCoords };

const statusOf = (err: unknown): number | undefined =>
    typeof err === 'object' && err !== null && 'statusCode' in err ? Number((err as { statusCode: unknown }).statusCode) : undefined;

/**
 * The luxury villas page: every villa, both markets, loaded once and filtered
 * on the page (switching the market tab costs no request); sold and let villas
 * are folded in once the status filter asks for them. The shared parts come
 * from search's listing-search core.
 */
export function useVillaSearch() {
    const { t } = useTranslation(['search', 'villas', 'common']);
    const { state, dispatch, updateSearchPageState } = useAppContext();
    const addSavedSearch = useAddSavedSearch();
    const { isAuthenticated, currentUser } = state;

    // Read once, at mount: later the page owns its filters.
    const deepLinkRef = useRef<VillaDeepLink | null>(null);
    if (deepLinkRef.current === null) deepLinkRef.current = readVillaDeepLink(typeof window === 'undefined' ? '' : window.location.search);
    const deepLink = deepLinkRef.current;

    const [listingMode, setListingMode] = useState<VillaListingMode>('any');

    const listings = useLoadedListings(
        signal => getSearchListings({ propertyType: 'luxury-villa' }, { signal }),
        err => {
            const status = statusOf(err);
            if (status !== undefined) return `${t('villas:fetchError', 'Failed to fetch villas')} (${status})`;
            return err instanceof Error ? err.message : t('common:unknownError', 'An unknown error occurred');
        },
    );
    const fetchVillas = listings.reload;
    useRealtimeProperties({ onPropertyCreated: fetchVillas, onPropertyUpdated: fetchVillas, onPropertyDeleted: fetchVillas });

    const listFilterLocks = useMemo(() => villaListLocks(listingMode), [listingMode]);
    const filterState = useListingFilters(() => initialVillaFilters(deepLink.destination));
    // Sold and let villas stay as the price history of their area; fetched only once asked for.
    const wantsClosed = (filterState.activeFilters.saleStatus ?? 'available') !== 'available';
    const { closedProperties: closedVillas, isLoadingClosed } = useClosedProperties(wantsClosed, { listingType: 'any', propertyType: 'luxury-villa' });
    const villaProperties = useMemo(
        () => (wantsClosed ? mergeById(listings.properties, closedVillas) : listings.properties),
        [wantsClosed, listings.properties, closedVillas],
    );

    const core = useListingSearchCore({
        t,
        filterState,
        defaultMobileView: 'list',
        properties: villaProperties,
        isLoading: listings.isLoading,
        listFilterLocks,
        // Back on this page, the map reopens where the visitor left it instead.
        initialFlyTo: () => (readMapView() ? null : deepLink.focus),
        focusMapOnProperty: state.searchPageState.focusMapOnProperty,
        updateSearchPageState,
    });
    const { filters, applyFilters, commitFilterChange, clearDrawnArea, setFlyToTarget, showToast } = core;

    const searchBox = useVillaSearchBox({
        filters, applyFilters, clearDrawnArea, setFlyToTarget, flyToSearched: core.flyToSearched,
        villas: villaProperties, reload: fetchVillas, listingMode, setListingMode, deepLink,
    });

    const handleFilterChange = useCallback((key: keyof Filters, value: Filters[keyof Filters]) => {
        if (key === 'propertyType' || key === 'listingType') return; // locked to luxury-villa; the market is the tabs
        commitFilterChange(key, { ...filters, [key]: value } as Filters);
    }, [filters, commitFilterChange]);

    /** Several filters changed together (a price range), run as one search; the locked fields stay put. */
    const handleFiltersPatch = useCallback((patch: Partial<Filters>) => {
        applyFilters(applyFilterPatch(filters, villaFilterPatch(patch)));
    }, [filters, applyFilters]);

    const handleResetFilters = useCallback(() => {
        applyFilters({ ...initialFilters, ...VILLA_DEFAULTS });
        setListingMode('any');
        clearDrawnArea();
        setFlyToTarget(REGION_VIEW);
    }, [applyFilters, clearDrawnArea, setFlyToTarget]);

    const handleSortChange = useCallback((sortBy: string) => applyFilters({ ...filters, sortBy }), [filters, applyFilters]);
    const handleListingModeChange = useCallback((mode: VillaListingMode) => setListingMode(mode), []);
    const flyTo = useCallback((center: [number, number], zoom: number) => setFlyToTarget({ center, zoom }), [setFlyToTarget]);

    const openSignUp = useCallback(() => dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } }), [dispatch]);
    // Every kind of save records the market actually being browsed.
    const filtersFor = useCallback((isAreaOnly: boolean) => {
        const saved = villaSaveFilters(filters, listingMode, isAreaOnly);
        return { search: saved, view: saved };
    }, [filters, listingMode]);
    const isFormSearchActive = useMemo(() => isVillaFormSearchActive(filters), [filters]);
    const { isSaving, handleSaveSearchArea } = useListingSaveSearch({
        isAuthenticated, openSignUp, addSavedSearch,
        drawnBounds: core.drawnBounds, mapBounds: core.mapBounds,
        isFormSearchActive, filtersFor, showToast, t, namer: SEARCH_NAMER,
        failText: t('search:couldNotSaveSearch', 'Could not save search.'),
    });

    return {
        t, state, dispatch,
        villaProperties,
        totalVillaCount: listings.total,
        isLoading: listings.isLoading || isLoadingClosed,
        error: listings.error,
        filters,
        activeFilters: core.activeFilters,
        listingMode, handleListingModeChange,
        isAuthenticated, currentUser,
        mobileView: core.mobileView, setMobileView: core.setMobileView,
        isMobile: core.isMobile, isTablet: core.isTablet,
        toast: core.toast, setToast: core.setToast,
        isDrawing: core.isDrawing,
        flyToTarget: core.flyToTarget,
        hoveredPropertyId: core.hoveredPropertyId, setHoveredPropertyId: core.setHoveredPropertyId,
        userLocation: core.userLocation,
        mapBounds: core.mapBounds, drawnBounds: core.drawnBounds,
        baseFilteredProperties: core.baseFilteredProperties,
        mapProperties: core.mapProperties,
        listProperties: core.listProperties,
        fallbackLocation: core.fallbackLocation,
        isTextRelaxed: core.isTextRelaxed,
        outOfArea: core.outOfArea,
        isQueryUnmatched: core.isQueryUnmatched,
        isSearchingLocation: searchBox.isSearchingLocation,
        handleSuggestionClick: searchBox.handleSuggestionClick,
        handleDestinationSelect: searchBox.handleDestinationSelect,
        toggleDrawing: core.toggleDrawing,
        handleDrawComplete: core.handleDrawComplete,
        handleFilterChange,
        handleFiltersPatch,
        handleSearch: searchBox.handleSearch,
        handleResetFilters,
        handleSortChange,
        handleMapMove: core.handleMapMove,
        handleRecenterOnUser: core.handleRecenterOnUser,
        handleResetView: core.handleResetView,
        onFlyComplete: core.onFlyComplete,
        fetchVillas,
        isSaving,
        handleSaveSearchArea,
        showToast,
        flyTo,
    };
}
