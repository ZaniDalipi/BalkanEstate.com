import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import type { Filters } from '@/types';
import { recallSearch, rememberSearch } from '../../data/lastSearch';
import { filtersFromSearch, hasSearchParams, searchFromFilters } from '../../domain/searchCriteria';

interface Handlers {
    /** A bare `/search` (the sidebar) brings back the last search. */
    restore: (filters: Filters) => void;
    /** A link that names its own search was opened. */
    onLinked: () => void;
}

const isSearchPath = () => /\/search\/?$/.test(window.location.pathname);

/**
 * Coming to the page through a bare link continues the last search; Back never
 * does, since that entry's URL already says what it showed. Returns false
 * until it is known which search is open, so nothing is asked for too early.
 */
export function useRememberedSearch(criteria: Filters, handlers: Handlers): boolean {
    const { key, search } = useLocation();
    const isBack = useNavigationType() === 'POP';
    const [openedKey, setOpenedKey] = useState<string | null>(null);
    const handlersRef = useRef(handlers);
    handlersRef.current = handlers;
    const isReady = openedKey === key;

    useEffect(() => {
        if (!isBack) {
            const last = recallSearch();
            if (hasSearchParams(search)) handlersRef.current.onLinked();
            else if (last) handlersRef.current.restore(filtersFromSearch(last));
        }
        setOpenedKey(key);
        // `key` is one opening of the page; the rest describes that opening.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key]);

    useEffect(() => {
        // While leaving, the address bar already belongs to the next page.
        if (isReady && isSearchPath()) rememberSearch(searchFromFilters(criteria));
    }, [criteria, isReady]);

    return isReady;
}
