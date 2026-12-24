import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import type { Filters } from '@/src/shared/types/models';
import { recallSearch, rememberSearch } from '../../data/lastSearch';
import { AREA_PARAM, readAreaParam, writeAreaParam } from '../../domain/drawnArea';
import { filtersFromSearch, hasSearchParams, searchFromFilters } from '../../domain/searchCriteria';

interface Search {
    criteria: Filters;
    drawnBoundsJSON: string | null;
    /** A bare `/search` (the sidebar) brings back the last search. */
    restore: (filters: Filters, drawnBoundsJSON: string | null) => void;
}

const isSearchPath = () => /\/search\/?$/.test(window.location.pathname);

const asLink = (criteria: Filters, drawnBoundsJSON: string | null): string => {
    const params = new URLSearchParams(searchFromFilters(criteria));
    const area = writeAreaParam(drawnBoundsJSON);
    if (area) params.set(AREA_PARAM, area);
    return params.toString();
};

/**
 * Coming to the page through a bare link continues the last search; Back never
 * does, since that entry's URL already says what it showed. Returns false
 * until it is known which search is open, so nothing is asked for too early.
 */
export function useRememberedSearch({ criteria, drawnBoundsJSON, restore }: Search): boolean {
    const { key, search } = useLocation();
    const isBack = useNavigationType() === 'POP';
    const [openedKey, setOpenedKey] = useState<string | null>(null);
    const restoreRef = useRef(restore);
    restoreRef.current = restore;
    const isReady = openedKey === key;

    useEffect(() => {
        const last = recallSearch();
        if (!isBack && last && !hasSearchParams(search)) {
            restoreRef.current(filtersFromSearch(last), readAreaParam(new URLSearchParams(last).get(AREA_PARAM)));
        }
        setOpenedKey(key);
        // `key` is one opening of the page; the rest describes that opening.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    useEffect(() => {
        // While leaving, the address bar already belongs to the next page.
        if (isReady && isSearchPath()) rememberSearch(asLink(criteria, drawnBoundsJSON));
    }, [criteria, drawnBoundsJSON, isReady]);

    return isReady;
}
