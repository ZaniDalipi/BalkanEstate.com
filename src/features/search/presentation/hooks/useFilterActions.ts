import { useCallback } from 'react';
import { BALKAN_COUNTRIES, type CountryData } from '@/src/shared/geo/countries';
import type { Filters } from '@/src/shared/types/models';
import { applyFilterChange, applyFilterPatch } from '@/src/shared/property/bedroomFilter';
import type { MapTarget } from '../../domain/frameSearch';

const WHOLE_REGION: MapTarget = { center: [44.2, 19.9], zoom: 7 };

interface Options {
    filters: Filters;
    applyFilters: (next: Filters) => void;
    typeText: (text: string) => void;
    flyTo: (target: MapTarget) => void;
    /** What resetting goes back to. */
    defaults: Filters;
    clearDrawnArea: () => void;
    onCountryChosen: (country: CountryData) => void;
}

/** What the filter controls do. Each choice is one search and one step for Back. */
export function useFilterActions({ filters, applyFilters, typeText, flyTo, defaults, clearDrawnArea, onCountryChosen }: Options) {
    const handleFilterChange = useCallback(<K extends keyof Filters>(name: K, value: Filters[K]) => {
        const next = applyFilterChange(filters, name, value);
        if (name === 'query') {
            typeText(next.query);
            return;
        }
        applyFilters(next);
        const country = name === 'country' ? BALKAN_COUNTRIES[next.country] : undefined;
        if (country) onCountryChosen(country);
    }, [filters, applyFilters, typeText, onCountryChosen]);

    /** Several filters changed together (a price range), run as one search. */
    const handleFiltersPatch = useCallback((patch: Partial<Filters>) => applyFilters(applyFilterPatch(filters, patch)), [filters, applyFilters]);
    const handleSortChange = useCallback((sortBy: string) => applyFilters({ ...filters, sortBy }), [filters, applyFilters]);

    const resetFilters = useCallback(() => {
        applyFilters(defaults);
        clearDrawnArea();
        flyTo(WHOLE_REGION);
    }, [applyFilters, defaults, clearDrawnArea, flyTo]);

    return { handleFilterChange, handleFiltersPatch, handleSortChange, resetFilters };
}
