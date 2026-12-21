import { useEffect, useRef, useState } from 'react';
import { onRouteChange, replaceQueryString } from '@/src/app/router/navigation';
import type { Filters } from '@/types';
import { filtersFromSearch, hasSearchParams, searchFromFilters } from '../../domain/searchCriteria';

const onSearchPage = () => /\/search\/?$/.test(window.location.pathname);

/**
 * Keeps the buy page's filters and its address bar saying the same thing.
 *
 * A URL that names filters wins (shared link, reload, Back). A bare `/search`
 * (the sidebar) keeps the filters already chosen and writes them into the URL.
 */
export function useSearchUrlSync(activeFilters: Filters, applyFilters: (filters: Filters) => void): void {
    const [isReady, setIsReady] = useState(false);
    const [routeChanges, setRouteChanges] = useState(0);
    const applyRef = useRef(applyFilters);
    applyRef.current = applyFilters;

    useEffect(() => {
        const readUrl = () => {
            if (onSearchPage() && hasSearchParams(window.location.search)) {
                applyRef.current(filtersFromSearch(window.location.search));
            }
        };
        readUrl();
        setIsReady(true);
        return onRouteChange(() => {
            readUrl();
            setRouteChanges((n) => n + 1);
        });
    }, []);

    useEffect(() => {
        // Not before the URL has been read, or the old filters would overwrite it.
        if (!isReady || !onSearchPage()) return;
        const next = searchFromFilters(activeFilters, window.location.search);
        if (next !== window.location.search.replace(/^\?/, '')) replaceQueryString(next);
    }, [activeFilters, isReady, routeChanges]);
}
