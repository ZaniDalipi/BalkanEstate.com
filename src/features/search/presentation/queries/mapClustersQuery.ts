import { getMapClusters, propertyKeys } from '@/src/features/properties';
import { initialFilters, type Filters } from '@/src/shared/types/models';
import { extraSearchParams, type SearchArea } from '../../domain/databaseSearch';

export interface ClustersRequest {
    /** From `serverSearchFilters`. */
    filters: Filters;
    area: SearchArea | null;
    text: string | null;
    zoom: number;
}

/** Counts do not depend on the order of the list. */
const unsorted = (filters: Filters): Filters => ({ ...filters, sortBy: initialFilters.sortBy });

/** Under `propertyKeys.lists()`, so a listing change anywhere refreshes them. */
export const mapClustersKey = ({ filters, ...rest }: ClustersRequest) =>
    propertyKeys.list({ clusters: unsorted(filters), ...rest });

export function fetchMapClusters({ filters, area, text, zoom }: ClustersRequest, signal?: AbortSignal) {
    const edges = Object.fromEntries(Object.entries(area ?? {}).map(([edge, value]) => [edge, String(value)]));
    return getMapClusters({ ...unsorted(filters), query: text ?? '' }, {
        signal,
        extra: { ...extraSearchParams(filters), ...edges, zoom: String(zoom) },
    });
}
