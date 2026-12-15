import { useCallback, useMemo, useState } from 'react';
import type { TFunction } from 'i18next';
import type { Filters, Property, SearchPageState } from '@/types';
import { filterProperties } from '@/utils/propertyUtils';
import { getCountryData } from '@/src/shared/geo/countries';
import { frameSearchTarget } from '../../../domain/frameSearch';
import type { FlyTarget } from '../../../domain/mapBounds';
import { useSearchResults } from '../search-page/useSearchResults';
import type { ListingFilterState } from './useListingFilters';
import { useMapAreas } from './useMapAreas';
import { useMapFocusHandover } from './useMapFocusHandover';
import { useSearchLayout, type MobileView } from './useSearchLayout';
import { useUserLocation } from './useUserLocation';

/** The whole region, where "reset view" goes. */
export const REGION_VIEW: FlyTarget = { center: [42.5, 20.5], zoom: 6 };

interface ListingSearchCoreInput {
    t: TFunction;
    /** The page's filter state (`useListingFilters`), made first so the page can load by it. */
    filterState: ListingFilterState;
    defaultMobileView: MobileView;
    /** Everything the page holds; the list and the map draw from it. */
    properties: Property[];
    isLoading: boolean;
    /** Filters the page locks over the applied ones (villas: the type and the market). Keep it memoized. */
    listFilterLocks?: Partial<Filters>;
    /** Where the map flies when the page opens (a deep link), if anywhere. */
    initialFlyTo?: () => FlyTarget | null;
    focusMapOnProperty: SearchPageState['focusMapOnProperty'];
    updateSearchPageState: (patch: Partial<SearchPageState>) => void;
}

/**
 * What the rentals and villas pages share with each other (and in spirit with
 * the buy page): the filter state, the layout, the map's view and drawn area,
 * the list narrowed to the view, flying to a searched place framed around the
 * homes it found, and the toast. Each page adds its own searching and saving.
 */
export function useListingSearchCore(input: ListingSearchCoreInput) {
    const { t, properties, isLoading, listFilterLocks } = input;
    const { filters, activeFilters, applyFilters, typeQuery } = input.filterState;
    const layout = useSearchLayout(input.defaultMobileView);
    const areas = useMapAreas();
    const { clearDrawnArea, setDrawnArea, stopDrawing } = areas;
    const userLocation = useUserLocation();
    const [flyToTarget, setFlyToTarget] = useState<FlyTarget | null>(() => input.initialFlyTo?.() ?? null);
    const [hoveredPropertyId, setHoveredPropertyId] = useState<string | null>(null);
    const [toast, setToast] = useState<{ show: boolean; message: string; type: 'success' | 'error' }>({ show: false, message: '', type: 'success' });
    useMapFocusHandover(input.focusMapOnProperty, input.updateSearchPageState, setFlyToTarget, layout.setMobileView);

    const listFilters = useMemo(() => (listFilterLocks ? { ...activeFilters, ...listFilterLocks } : activeFilters), [listFilterLocks, activeFilters]);
    const results = useSearchResults({
        properties, activeFilters: listFilters, drawnBounds: areas.drawnBounds, mapBounds: areas.mapBounds, showAll: false, isLoading,
    });

    const showToast = useCallback((message: string, type: 'success' | 'error') => setToast({ show: true, message, type }), []);

    /**
     * Apply a changed filter. A picked country flies the map there (the select
     * carries names, so either spelling resolves); typed text waits for the
     * pause; anything else applies at once.
     */
    const commitFilterChange = useCallback((key: keyof Filters, next: Filters) => {
        const value = next[key];
        if (key === 'country' && value && value !== 'any') {
            const country = getCountryData(String(value));
            if (country) {
                applyFilters(next);
                clearDrawnArea();
                setFlyToTarget({ center: country.center, zoom: country.zoom });
                return;
            }
        }
        if (key === 'query') typeQuery(next);
        else applyFilters(next);
    }, [applyFilters, typeQuery, clearDrawnArea]);

    /** Fly to a searched place, framed so the homes the list will show are on screen. */
    const flyToSearched = useCallback((target: FlyTarget, forFilters: Filters) => {
        const strict = filterProperties(properties, forFilters);
        const answering = strict.length > 0 ? strict : filterProperties(properties, { ...forFilters, query: '' });
        setFlyToTarget(frameSearchTarget(target, answering) ?? target);
    }, [properties]);

    /** A drawn area replaces the typed text: the area is the search now. */
    const handleDrawComplete = useCallback((bounds: Parameters<typeof setDrawnArea>[0]) => {
        setDrawnArea(bounds);
        if (bounds) applyFilters({ ...filters, query: '' });
        stopDrawing();
    }, [setDrawnArea, stopDrawing, applyFilters, filters]);

    const handleRecenterOnUser = useCallback(() => {
        if (userLocation) setFlyToTarget({ center: userLocation, zoom: 14 });
        else showToast(t('search:locationUnavailable', 'Your location is not available.'), 'error');
    }, [userLocation, showToast, t]);

    const handleResetView = useCallback(() => setFlyToTarget(REGION_VIEW), []);
    const onFlyComplete = useCallback(() => setFlyToTarget(null), []);

    return {
        filters, activeFilters, applyFilters, commitFilterChange,
        ...layout,
        mapBounds: areas.mapBounds, drawnBounds: areas.drawnBounds, mapCentre: areas.mapCentre,
        handleMapMove: areas.handleMapMove, clearDrawnArea,
        isDrawing: areas.isDrawing, toggleDrawing: areas.toggleDrawing, handleDrawComplete,
        userLocation, handleRecenterOnUser,
        flyToTarget, setFlyToTarget, flyToSearched,
        handleResetView, onFlyComplete,
        hoveredPropertyId, setHoveredPropertyId,
        toast, setToast, showToast,
        ...results,
    };
}
