import { useCallback, useMemo } from 'react';
import { useQueryStates } from 'nuqs';
import { initialFilters, type Filters } from '@/src/shared/types/property.types';
import { readText, urlKeys, writeFilter } from '../../domain/searchCriteria';
import { searchParsersFor } from '../searchParsers';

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
export function useSearchCriteria(defaults: Filters = initialFilters): [Filters, (next: Filters, change?: CriteriaChange) => void] {
    const parsers = useMemo(() => searchParsersFor(defaults), [defaults]);
    const [params, setParams] = useQueryStates(parsers);

    const criteria = useMemo<Filters>(() => {
        const { q, city, destination, ...filters } = params;
        const chosen = Object.entries(filters).filter(([, value]) => value !== null);
        return { ...defaults, ...(Object.fromEntries(chosen) as Partial<Filters>), query: q ?? readText(city ?? destination ?? '') ?? '' };
    }, [params, defaults]);

    const setCriteria = useCallback(
        (next: Filters, { history = 'push' }: CriteriaChange = {}) => {
            const filters = urlKeys(defaults).map((key) => [key, writeFilter(key, next[key], defaults) === null ? null : next[key]]);
            void setParams({ ...Object.fromEntries(filters), q: next.query.trim() || null, city: null, destination: null }, { history });
        },
        [setParams, defaults],
    );

    return [criteria, setCriteria];
}
