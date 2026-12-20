import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import { useAddSavedSearch } from '@/src/features/saved';
import { generateSearchName, generateSearchNameFromCoords } from '@/services/geminiService';
import type { Filters } from '@/types';
import { readRentHandoff, useListingFilters, useListingSearchCore, useLoadedListings, useListingSaveSearch, REGION_VIEW } from '@/src/features/search';
import { getSearchListings, useRealtimeProperties } from '@/src/features/properties';
import { applyFilterChange, applyFilterPatch } from '@/utils/bedroomFilter';
import { RENTAL_DEFAULTS, initialRentalFilters, isRentalFormSearchActive, rentalSaveFilters } from '../../domain/rentalFilters';
import { useRentalSearchBox } from './useRentalSearchBox';

/** Saved searches are named by the AI service. */
const SEARCH_NAMER = { fromFilters: generateSearchName, fromCoords: generateSearchNameFromCoords };

const statusOf = (err: unknown): number | undefined =>
    typeof err === 'object' && err !== null && 'statusCode' in err ? Number((err as { statusCode: unknown }).statusCode) : undefined;

/**
 * The rentals page: every rental (luxury villas have their own page) loaded
 * once and filtered on the page, the map and the list, the search box, and
 * "save search". The shared parts come from search's listing-search core.
 */
export function useRentalSearch() {
    const { t } = useTranslation(['search', 'rental', 'common']);
    const { state, dispatch, updateSearchPageState } = useAppContext();
    const addSavedSearch = useAddSavedSearch();
    const { isAuthenticated, currentUser } = state;

    const listings = useLoadedListings(
        signal => getSearchListings({ listingType: 'rent', excludePropertyType: 'luxury-villa' }, { defaultListingType: 'rent', signal }),
        err => (statusOf(err) !== undefined
            ? t('rental:fetchError', 'Failed to fetch rental properties')
            : err instanceof Error ? err.message : String(err)),
    );
    const fetchRentals = listings.reload;
    useRealtimeProperties({ onPropertyCreated: fetchRentals, onPropertyUpdated: fetchRentals, onPropertyDeleted: fetchRentals });

    // `?q=`/`?city=`, `?country=`, `?propertyType=` (or an AI search handed over from the buy page) is read in the
    // initialiser, so the very first render is already filtered.
    const filterState = useListingFilters(() => initialRentalFilters(
        readRentHandoff((window.history.state as { usr?: unknown } | null)?.usr),
        window.location.search,
    ));
    const core = useListingSearchCore({
        t,
        filterState,
        defaultMobileView: 'map',
        properties: listings.properties,
        isLoading: listings.isLoading,
        focusMapOnProperty: state.searchPageState.focusMapOnProperty,
        updateSearchPageState,
    });
    const { filters, applyFilters, commitFilterChange, clearDrawnArea, setFlyToTarget, showToast } = core;

    const searchBox = useRentalSearchBox({ filters, applyFilters, clearDrawnArea, flyToSearched: core.flyToSearched });

    // The page's controls hand over a key and its value as separate, loosely typed arguments.
    const handleFilterChange = useCallback((key: keyof Filters, value: Filters[keyof Filters]) => {
        commitFilterChange(key, applyFilterChange(filters, key, value as Filters[typeof key]));
    }, [filters, commitFilterChange]);

    /** Several filters changed together (a price range), run as one search. */
    const handleFiltersPatch = useCallback((patch: Partial<Filters>) => {
        applyFilters(applyFilterPatch(filters, patch));
    }, [filters, applyFilters]);

    const handleResetFilters = useCallback(() => {
        applyFilters(RENTAL_DEFAULTS);
        clearDrawnArea();
        setFlyToTarget(REGION_VIEW);
    }, [applyFilters, clearDrawnArea, setFlyToTarget]);

    const handleSortChange = useCallback((sortBy: string) => applyFilters({ ...filters, sortBy }), [filters, applyFilters]);

    const openSignUp = useCallback(() => dispatch({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'signup' } }), [dispatch]);
    const filtersFor = useCallback((isAreaOnly: boolean) => rentalSaveFilters(filters, isAreaOnly), [filters]);
    const isFormSearchActive = useMemo(() => isRentalFormSearchActive(filters), [filters]);
    const { isSaving, handleSaveSearchArea } = useListingSaveSearch({
        isAuthenticated, openSignUp, addSavedSearch,
        drawnBounds: core.drawnBounds, mapBounds: core.mapBounds,
        isFormSearchActive, filtersFor, showToast, t, namer: SEARCH_NAMER,
        failText: t('search:couldNotSaveSearch', 'Could not save search. AI might be busy.'),
    });

    return {
        t, state, dispatch,
        rentalProperties: listings.properties,
        isLoading: listings.isLoading,
        error: listings.error,
        filters,
        activeFilters: core.activeFilters,
        isAuthenticated, currentUser,
        mobileView: core.mobileView, setMobileView: core.setMobileView,
        isMobile: core.isMobile, isTablet: core.isTablet,
        toast: core.toast, setToast: core.setToast,
        isDrawing: core.isDrawing,
        flyToTarget: core.flyToTarget,
        isSearchingLocation: searchBox.isSearchingLocation,
        hoveredPropertyId: core.hoveredPropertyId, setHoveredPropertyId: core.setHoveredPropertyId,
        userLocation: core.userLocation,
        mapBounds: core.mapBounds, mapCentre: core.mapCentre, drawnBounds: core.drawnBounds,
        baseFilteredProperties: core.baseFilteredProperties,
        mapProperties: core.mapProperties,
        listProperties: core.listProperties,
        fallbackLocation: core.fallbackLocation,
        isTextRelaxed: core.isTextRelaxed,
        outOfArea: core.outOfArea,
        isQueryUnmatched: core.isQueryUnmatched,
        handleSelectSuggestion: searchBox.handleSelectSuggestion,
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
        fetchRentals,
        isSaving,
        handleSaveSearchArea,
        showToast,
    };
}
