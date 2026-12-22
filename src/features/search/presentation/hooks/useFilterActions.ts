import { useCallback } from 'react';
import L from 'leaflet';
import { useAppContext } from '@/context/AppContext';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { initialFilters, type Filters } from '@/types';
import { applyFilterChange, applyFilterPatch } from '@/utils/bedroomFilter';
import type { MapTarget } from '../../frameSearch';
import { serializeBounds } from '../mapBounds';

const WHOLE_REGION: MapTarget = { center: [44.2, 19.9], zoom: 7 };

interface Options {
    filters: Filters;
    applyFilters: (next: Filters) => void;
    typeText: (text: string) => void;
    flyTo: (target: MapTarget) => void;
}

/** What the filter controls do. Each choice is one search and one step for Back. */
export function useFilterActions({ filters, applyFilters, typeText, flyTo }: Options) {
    const { updateSearchPageState } = useAppContext();

    const handleFilterChange = useCallback(<K extends keyof Filters>(name: K, value: Filters[K]) => {
        const next = applyFilterChange(filters, name, value);
        if (name === 'query') {
            typeText(next.query);
            return;
        }
        applyFilters(next);
        const country = name === 'country' ? BALKAN_COUNTRIES[next.country] : undefined;
        if (country) updateSearchPageState({ drawnBoundsJSON: serializeBounds(L.latLngBounds(country.bounds[0], country.bounds[1])) });
    }, [filters, applyFilters, typeText, updateSearchPageState]);

    /** Several filters changed together (a price range), run as one search. */
    const handleFiltersPatch = useCallback((patch: Partial<Filters>) => applyFilters(applyFilterPatch(filters, patch)), [filters, applyFilters]);
    const handleSortChange = useCallback((sortBy: string) => applyFilters({ ...filters, sortBy }), [filters, applyFilters]);

    const resetFilters = useCallback(() => {
        applyFilters(initialFilters);
        updateSearchPageState({ drawnBoundsJSON: null });
        flyTo(WHOLE_REGION);
    }, [applyFilters, updateSearchPageState, flyTo]);

    return { handleFilterChange, handleFiltersPatch, handleSortChange, resetFilters };
}
