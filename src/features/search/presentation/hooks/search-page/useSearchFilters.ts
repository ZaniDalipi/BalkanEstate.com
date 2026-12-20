import { useCallback, useEffect, useRef, useState } from 'react';
import { initialFilters, type Filters, type SearchPageState } from '@/types';
import { applyFilterChange, applyFilterPatch } from '@/utils/bedroomFilter';
import { countryBox, countryFlyTarget } from '../../../domain/countryTargets';
import { serializeBox, type FlyTarget } from '../../../domain/mapBounds';

const QUERY_DEBOUNCE_MS = 300;
/** "Reset" flies back to the whole region. */
const REGION_VIEW: FlyTarget = { center: [44.2, 19.9], zoom: 7 };

interface SearchFiltersInput {
    filters: Filters;
    activeFilters: Filters;
    isFiltersOpen: boolean;
    isMobile: boolean;
    updateSearchPageState: (patch: Partial<SearchPageState>) => void;
    setFlyToTarget: (target: FlyTarget) => void;
    setShowAllOnMobile: (showAll: boolean) => void;
}

/**
 * The form's filters. `filters` is what the form shows, `activeFilters` what
 * the list is searched by: typed text reaches the search 300ms after the last
 * key, everything else at once. A country draws its own area and flies there.
 * The phone's filter sheet edits a copy, applied only by its Apply button.
 */
export function useSearchFilters({
    filters, activeFilters, isFiltersOpen, isMobile, updateSearchPageState, setFlyToTarget, setShowAllOnMobile,
}: SearchFiltersInput) {
    const [localFilters, setLocalFilters] = useState<Filters>(filters);
    const queryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // The sheet starts from the form's filters each time it opens.
    useEffect(() => {
        if (isFiltersOpen) setLocalFilters(filters);
    }, [isFiltersOpen, filters]);

    useEffect(() => () => {
        if (queryTimer.current) clearTimeout(queryTimer.current);
    }, []);

    const handleFilterChange = useCallback(<K extends keyof Filters>(name: K, value: Filters[K]) => {
        const next = applyFilterChange(filters, name, value);

        if (name === 'country' && value && value !== 'any') {
            const target = countryFlyTarget(value as string);
            const box = countryBox(value as string);
            if (target && box) {
                setFlyToTarget(target);
                updateSearchPageState({ filters: next, activeFilters: next, drawnBoundsJSON: serializeBox(box) });
                return;
            }
        }

        if (name === 'query') {
            updateSearchPageState({ filters: next });
            if (queryTimer.current) clearTimeout(queryTimer.current);
            queryTimer.current = setTimeout(() => updateSearchPageState({ activeFilters: next }), QUERY_DEBOUNCE_MS);
            return;
        }

        updateSearchPageState({ filters: next, activeFilters: next });
    }, [filters, updateSearchPageState, setFlyToTarget]);

    /** Several filters changed together (a price range), run as one search. */
    const handleFiltersPatch = useCallback((patch: Partial<Filters>) => {
        const next = applyFilterPatch(filters, patch);
        updateSearchPageState({ filters: next, activeFilters: next });
    }, [filters, updateSearchPageState]);

    const handleLocalFilterChange = useCallback(<K extends keyof Filters>(name: K, value: Filters[K]) => {
        setLocalFilters(prev => applyFilterChange(prev, name, value));
    }, []);

    const handleResetFilters = useCallback(() => {
        const reset: Partial<SearchPageState> = { filters: initialFilters, activeFilters: initialFilters, drawnBoundsJSON: null };
        if (isMobile) {
            reset.isFiltersOpen = false;
            // On a phone a reset lists every match, whatever the map shows, until the map moves.
            setShowAllOnMobile(true);
        }
        updateSearchPageState(reset);
        setLocalFilters(initialFilters);
        setFlyToTarget(REGION_VIEW);
    }, [isMobile, updateSearchPageState, setFlyToTarget, setShowAllOnMobile]);

    const handleSortChange = useCallback((value: string) => {
        updateSearchPageState({ filters: { ...filters, sortBy: value }, activeFilters: { ...activeFilters, sortBy: value } });
    }, [filters, activeFilters, updateSearchPageState]);

    const handleApplyFiltersFromModal = useCallback(() => {
        updateSearchPageState({ filters: localFilters, activeFilters: localFilters, isFiltersOpen: false, drawnBoundsJSON: null });
    }, [localFilters, updateSearchPageState]);

    return {
        localFilters, handleFilterChange, handleFiltersPatch, handleLocalFilterChange, handleResetFilters, handleSortChange, handleApplyFiltersFromModal,
    };
}
