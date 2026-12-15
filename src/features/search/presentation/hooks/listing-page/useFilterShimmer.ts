import { useEffect, useRef, useState } from 'react';

/**
 * A filter change reads as a deliberate refresh: placeholders for `shimmerMs`,
 * then the cards fly in (for 2 s). Keyed on the applied filters, so a
 * half-typed place name does not flash the placeholders. Not on first render.
 */
export function useFilterShimmer(filtersKey: string, shimmerMs: number) {
    const [isSearchFiltering, setIsSearchFiltering] = useState(false);
    const [animateFilteredCards, setAnimateFilteredCards] = useState(false);
    const isFirstFilterRender = useRef(true);
    const filteringTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        if (isFirstFilterRender.current) { isFirstFilterRender.current = false; return; }
        setIsSearchFiltering(true);
        setAnimateFilteredCards(false);
        if (filteringTimer.current) clearTimeout(filteringTimer.current);
        filteringTimer.current = setTimeout(() => {
            setIsSearchFiltering(false);
            setAnimateFilteredCards(true);
        }, shimmerMs);
        return () => { if (filteringTimer.current) clearTimeout(filteringTimer.current); };
    }, [filtersKey, shimmerMs]);

    useEffect(() => {
        if (!animateFilteredCards) return;
        const timer = setTimeout(() => setAnimateFilteredCards(false), 2000);
        return () => clearTimeout(timer);
    }, [animateFilteredCards]);

    return { isSearchFiltering, animateFilteredCards };
}
