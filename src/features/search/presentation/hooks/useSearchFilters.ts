import { useRememberedSearch } from './useRememberedSearch';
import { useUrlFilters } from './useUrlFilters';

/** The buy page's filters: those in the URL, and the last search when a bare link opens the page. */
export function useSearchFilters(onReplaced: () => void) {
    const { commit, ...filters } = useUrlFilters(onReplaced);
    const isReady = useRememberedSearch(filters.criteria, {
        restore: (last) => commit(last, 'replace'),
        onLinked: onReplaced,
    });
    return { ...filters, isReady };
}
