import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import type { Filters, Property } from '@/src/shared/types/models';
import type { MapCluster } from '@/src/shared/geo/mapCluster';
import { fetchMapClusters, mapClustersKey } from '../queries/mapClustersQuery';
import { searchArea, serverSearchFilters } from '../../domain/databaseSearch';
import { zoomForArea } from '../../domain/mapCrowd';

const REGION_ZOOM = 7;

export interface MapCrowd {
    /** Matches in the area asked for, which is a little wider than the view. */
    total: number;
    clusters: MapCluster[];
    pins: Property[];
}

/**
 * Counts per spot from the server, for a view with more matches than are
 * loaded. Null while there is no such `question`, or no answer yet: the
 * loaded listings are drawn until then.
 */
export function useMapClusters(
    criteria: Filters,
    view: { mapBoundsJSON: string | null; zoom: number | null },
    question: { text: string | null } | null,
): MapCrowd | null {
    const { mapBoundsJSON } = view;
    const area = useMemo(() => searchArea(mapBoundsJSON), [mapBoundsJSON]);
    const filters = useMemo(() => serverSearchFilters(criteria), [criteria]);
    const zoom = Math.round(view.zoom ?? (area ? zoomForArea(area) : REGION_ZOOM));
    const request = { filters, area, zoom, text: question?.text ?? null };

    const { data } = useQuery({
        queryKey: mapClustersKey(request),
        queryFn: ({ signal }) => fetchMapClusters(request, signal),
        enabled: question !== null,
        staleTime: 60 * 1000,
        refetchOnMount: 'always',
        // The bubbles on screen stay until the new counts replace them.
        placeholderData: keepPreviousData,
    });

    return useMemo(
        () => (question && data ? { total: data.total, clusters: data.clusters, pins: data.listings } : null),
        [question, data],
    );
}
