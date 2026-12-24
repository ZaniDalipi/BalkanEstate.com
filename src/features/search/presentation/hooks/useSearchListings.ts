import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { mergeById } from '@/src/shared/property/propertyUtils';
import type { Filters, Property } from '@/src/shared/types/models';
import { NAMED_LIMIT, VIEW_LIMIT } from '../../domain/mapCrowd';
import { databaseText, searchArea, serverSearchFilters } from '../../domain/databaseSearch';
import { fetchSearchListings, searchListingsKey, type ListingsRequest } from '../queries/searchListingsQuery';

const NONE: Property[] = [];
/** For a crowded view whose matches cannot be counted instead, so no pin is missing. */
const DENSE_LIMIT = 3000;
const ELSEWHERE_LIMIT = 200;
/** With fewer than this in view, listings elsewhere are worth having ready. */
const SPARSE = 50;

interface Options {
    /** The map is on screen, so a missing view only means it has not reported yet. */
    isMapShown: boolean;
    /** False while the search is still being worked out. */
    enabled: boolean;
    /** An area drawn on the map: listed in full even when the view around it is crowded. */
    drawnBoundsJSON: string | null;
    /** The map draws counts instead when the view is crowded. */
    isCounted: boolean;
}

function useListings(request: ListingsRequest, enabled: boolean) {
    const query = useQuery({
        queryKey: searchListingsKey(request),
        queryFn: ({ signal }) => fetchSearchListings(request, signal),
        enabled,
        staleTime: 60 * 1000,
        // A listing added or edited on another page shows on return.
        refetchOnMount: 'always',
        placeholderData: keepPreviousData,
    });
    return {
        rows: (enabled && query.data) || NONE,
        isPending: enabled && query.isFetching && (query.isPending || query.isPlaceholderData),
        isAnswered: enabled && query.isSuccess && !query.isPlaceholderData,
        isError: enabled && query.isError,
        refetch: query.refetch,
    };
}

/**
 * Asks the database for the search: what is in the map view, what the typed
 * text names wherever it is, and a few listings elsewhere when the view holds
 * little. A search replaced before it is answered is cancelled.
 */
export function useSearchListings(criteria: Filters, mapBoundsJSON: string | null, { isMapShown, enabled, drawnBoundsJSON, isCounted }: Options) {
    const filters = useMemo(() => serverSearchFilters(criteria), [criteria]);
    const area = useMemo(() => searchArea(mapBoundsJSON), [mapBoundsJSON]);
    const text = useMemo(() => databaseText(criteria.query), [criteria.query]);

    const inView = useListings({ filters, area, limit: VIEW_LIMIT }, enabled);
    const isDense = inView.isAnswered && inView.rows.length >= VIEW_LIMIT;
    const wholeView = useListings({ filters, area, limit: DENSE_LIMIT }, enabled && isDense && !isCounted && (area !== null || !isMapShown));
    const drawnArea = useMemo(() => searchArea(drawnBoundsJSON), [drawnBoundsJSON]);
    const drawn = useListings({ filters, area: drawnArea, limit: VIEW_LIMIT }, enabled && isDense && drawnArea !== null);
    const named = useListings({ filters, text, limit: NAMED_LIMIT }, enabled && text !== null);
    const isSparse = inView.isAnswered && inView.rows.length < SPARSE;
    const elsewhere = useListings({ filters, limit: ELSEWHERE_LIMIT }, enabled && area !== null && isSparse);

    const listings = useMemo(
        () => [inView.rows, wholeView.rows, drawn.rows, named.rows, elsewhere.rows].reduce(mergeById),
        [inView.rows, wholeView.rows, drawn.rows, named.rows, elsewhere.rows],
    );
    // Listings the database picked for exactly this search, text aside.
    const answeredIds = useMemo(() => {
        if (!inView.isAnswered) return undefined;
        const answered = [inView, wholeView, drawn, named, elsewhere].filter((query) => query.isAnswered);
        return new Set(answered.flatMap((query) => query.rows.map((p) => p.id)));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [inView.isAnswered, wholeView.isAnswered, drawn.isAnswered, named.isAnswered, elsewhere.isAnswered, listings]);

    return {
        listings,
        answeredIds,
        /** How many came back for the view and by name: a full answer means there may be more. */
        inViewCount: inView.rows.length,
        namedCount: named.rows.length,
        isPending: !enabled || inView.isPending || named.isPending || elsewhere.isPending,
        isError: inView.isError,
        retry: inView.refetch,
    };
}
