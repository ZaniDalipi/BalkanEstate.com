import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getProperties, propertyKeys } from '@/src/features/properties/api';
import { mergeById } from '@/utils/propertyUtils';
import type { Filters, Property } from '@/types';
import { extraSearchParams, searchArea, serverSearchFilters } from '../../domain/databaseSearch';

const NONE: Property[] = [];
/** Per request, so an answer costs the same however many listings exist. */
const IN_AREA_LIMIT = 500;
const ANYWHERE_LIMIT = 200;

/**
 * Asks the database for the listings that match the filters: those in the map
 * view, and the first few anywhere for when the view holds none.
 */
export function useSearchMatches(activeFilters: Filters, mapBoundsJSON: string | null) {
    const filters = useMemo(() => serverSearchFilters(activeFilters), [activeFilters]);
    const area = useMemo(() => searchArea(mapBoundsJSON), [mapBoundsJSON]);
    const extra = useMemo(() => ({ ...extraSearchParams(filters), count: 'false' }), [filters]);

    const inArea = useQuery({
        queryKey: propertyKeys.list({ search: filters, area }),
        queryFn: () => getProperties(filters, {
            limit: IN_AREA_LIMIT,
            extra: {
                ...extra,
                ...Object.fromEntries(Object.entries(area ?? {}).map(([edge, value]) => [edge, String(value)])),
            },
        }),
        enabled: area !== null,
        staleTime: 60 * 1000,
        placeholderData: keepPreviousData,
    });
    const anywhere = useQuery({
        queryKey: propertyKeys.list({ search: filters }),
        queryFn: () => getProperties(filters, { limit: ANYWHERE_LIMIT, extra }),
        staleTime: 60 * 1000,
        placeholderData: keepPreviousData,
    });

    const areaMatches = inArea.data ?? NONE;
    const anywhereMatches = anywhere.data ?? NONE;
    return {
        matches: useMemo(() => mergeById(areaMatches, anywhereMatches), [areaMatches, anywhereMatches]),
        isPendingMatches: [inArea, anywhere].some((q) => q.isFetching && (q.isPlaceholderData || q.isPending)),
    };
}
