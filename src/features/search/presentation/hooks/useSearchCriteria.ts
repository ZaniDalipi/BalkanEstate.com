import { useCallback, useMemo } from 'react';
import { useQueryStates } from 'nuqs';
import { initialFilters, type Filters } from '@/src/shared/types/property.types';
import { readText, URL_KEYS, writeFilter } from '../../domain/searchCriteria';
import { searchParsers } from '../searchParsers';

/**
 * `push` for a choice Back should undo, `replace` for what changes
 * continuously (a slider, a map move) or merely tidies the link.
 */
export interface CriteriaChange {
    history?: 'push' | 'replace';
}

/**
 * The search the URL describes, and the way to change it. The URL is the only
 * copy: reload, Back, a shared link and a click all end up here.
 */
export function useSearchCriteria(): [Filters, (next: Filters, change?: CriteriaChange) => void] {
    const [params, setParams] = useQueryStates(searchParsers);

    const criteria = useMemo<Filters>(() => {
        const { q, city, ...filters } = params;
        const chosen = Object.entries(filters).filter(([, value]) => value !== null);
        return { ...initialFilters, ...(Object.fromEntries(chosen) as Partial<Filters>), query: q ?? readText(city ?? '') ?? '' };
    }, [params]);

    const setCriteria = useCallback(
        (next: Filters, { history = 'push' }: CriteriaChange = {}) => {
            const filters = URL_KEYS.map((key) => [key, writeFilter(key, next[key]) === null ? null : next[key]]);
            void setParams({ ...Object.fromEntries(filters), q: next.query.trim() || null, city: null }, { history });
        },
        [setParams],
    );

    return [criteria, setCriteria];
}
