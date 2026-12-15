import { useCallback, useEffect, useRef, useState } from 'react';
import type { Filters } from '@/types';

/** How long typing pauses before the list follows the box. */
export const QUERY_DEBOUNCE_MS = 300;

/**
 * What the boxes show (`filters`) and what the list is filtered by
 * (`activeFilters`). Everything but the typed text moves both at once; the text
 * reaches the list a beat later, so a half-typed place name ("Tir") does not
 * empty the list before the word is finished.
 */
export function useListingFilters(initial: () => Filters) {
    const [filters, setFilters] = useState<Filters>(initial);
    const [activeFilters, setActiveFilters] = useState<Filters>(filters);
    const debounceRef = useRef<number | null>(null);

    const cancelPending = () => {
        if (debounceRef.current) {
            clearTimeout(debounceRef.current);
            debounceRef.current = null;
        }
    };

    /** Apply a filter set at once, cancelling any pending typed text. */
    const applyFilters = useCallback((next: Filters) => {
        cancelPending();
        setFilters(next);
        setActiveFilters(next);
    }, []);

    /** The box changes now; the list follows after the pause. */
    const typeQuery = useCallback((next: Filters) => {
        setFilters(next);
        cancelPending();
        debounceRef.current = window.setTimeout(() => setActiveFilters(next), QUERY_DEBOUNCE_MS);
    }, []);

    useEffect(() => cancelPending, []);

    return { filters, activeFilters, applyFilters, typeQuery };
}

export type ListingFilterState = ReturnType<typeof useListingFilters>;
