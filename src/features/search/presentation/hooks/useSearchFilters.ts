import { useDrawnArea } from './useDrawnArea';
import { useRememberedSearch } from './useRememberedSearch';
import { useUrlFilters } from './useUrlFilters';

/** The buy page's search: the one in the URL, and the last one when a bare link opens the page. */
export function useSearchFilters() {
    const { commit, ...filters } = useUrlFilters();
    const [drawnBoundsJSON, setDrawnArea] = useDrawnArea();
    const isReady = useRememberedSearch({
        criteria: filters.criteria,
        drawnBoundsJSON,
        restore: (last, area) => {
            commit(last, 'replace');
            setDrawnArea(area, 'replace');
        },
    });
    return { ...filters, drawnBoundsJSON, setDrawnArea, isReady };
}
