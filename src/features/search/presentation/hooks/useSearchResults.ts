import { useMemo } from 'react';
import type L from 'leaflet';
import { useClosedProperties, useRealtimeProperties } from '@/src/features/properties/hooks';
import { filterAndSortProperties, mergeById } from '@/utils/propertyUtils';
import { initialFilters, type Filters } from '@/types';
import { useFeatureMatches } from '../../hooks/useFeatureMatches';
import { canBeCounted, countWithin, crowdQuestion } from '../../domain/mapCrowd';
import { listInView } from '../listInView';
import { useMapClusters } from './useMapClusters';
import { useSearchListings } from './useSearchListings';
import { useSettled } from './useSettled';

/** A map still being zoomed or flung is not asked about. */
const VIEW_SETTLES_MS = 250;

interface View {
    mapBoundsJSON: string | null;
    mapZoom: number | null;
    drawnBoundsJSON: string | null;
    mapBounds: L.LatLngBounds | null;
    drawnBounds: L.LatLngBounds | null;
    isMapShown: boolean;
    showAll: boolean;
}

/** What the page shows for a search: the map's pins and the list, always from the same matches. */
export function useSearchResults(criteria: Filters, view: View, enabled: boolean) {
    const { mapBounds, drawnBounds, drawnBoundsJSON, isMapShown, showAll } = view;
    const mapBoundsJSON = useSettled(view.mapBoundsJSON, VIEW_SETTLES_MS);
    const zoom = useSettled(view.mapZoom, VIEW_SETTLES_MS);
    useRealtimeProperties();

    // Sold homes are fetched only once the sold filter asks for them.
    const wantsSold = (criteria.saleStatus ?? 'available') !== 'available';
    const { closedProperties, isLoadingClosed } = useClosedProperties(wantsSold, { listingType: 'sale' });
    // Sold homes are not on the market, which is all the server counts.
    const isCounted = !wantsSold && canBeCounted(criteria.query, zoom);
    const { listings, answeredIds, inViewCount, namedCount, isPending, isError, retry } = useSearchListings(
        criteria, mapBoundsJSON, { isMapShown, enabled, drawnBoundsJSON, isCounted },
    );
    const properties = useMemo(
        () => (wantsSold ? mergeById(listings, closedProperties) : listings),
        [wantsSold, listings, closedProperties],
    );

    // The database has already checked amenities against each whole listing;
    // only the sold homes, fetched without them, still need asking about.
    const soldMatches = useFeatureMatches(wantsSold ? criteria : initialFilters);
    const featureMatches = useMemo(
        () => (answeredIds ? new Set([...answeredIds, ...(soldMatches ?? [])]) : soldMatches),
        [answeredIds, soldMatches],
    );

    const strict = useMemo(
        () => filterAndSortProperties(properties, criteria, { featureMatches }),
        [properties, criteria, featureMatches],
    );

    // Matches already here show at once; placeholders only while the area on
    // screen has none and the database is still answering.
    const isAreaEmpty = useMemo(
        () => !strict.some((p) => !mapBounds || mapBounds.contains([p.lat, p.lng])),
        [strict, mapBounds],
    );
    const isLoading = isLoadingClosed || (isPending && isAreaEmpty);

    /**
     * An address ("Sukth, Durrës, Albania") is a place, not words a listing
     * contains. When the text matches nothing it is dropped and the map view
     * does the searching; the page says so.
     */
    const needsRelaxedText = !isLoading && strict.length === 0 && criteria.query.trim() !== '';
    const relaxed = useMemo(() => {
        if (!needsRelaxedText) return null;
        const anywhere = filterAndSortProperties(properties, { ...criteria, query: '' }, { featureMatches });
        return anywhere.length > 0 ? anywhere : null;
    }, [needsRelaxedText, properties, criteria, featureMatches]);

    const matches = relaxed ?? strict;
    const isTextDropped = relaxed !== null;
    const question = useMemo(
        () => (isCounted ? crowdQuestion({ query: criteria.query, zoom, isTextRelaxed: isTextDropped, inView: inViewCount, named: namedCount }) : null),
        [isCounted, criteria.query, zoom, isTextDropped, inViewCount, namedCount],
    );
    const crowd = useMapClusters(criteria, { mapBoundsJSON, zoom }, question);
    const list = useMemo(
        () => listInView(matches, { drawnBounds, mapBounds, showAll, isLoading }),
        [matches, drawnBounds, mapBounds, showAll, isLoading],
    );
    /** Matches the list stands for; more than it holds when the view is crowded. */
    const matchCount = useMemo(() => {
        const listed = list.listProperties.length;
        if (!crowd || list.outOfArea) return listed;
        const bounds = drawnBounds ?? (showAll ? null : mapBounds);
        const counted = bounds ? countWithin(crowd.clusters, crowd.pins, (spot) => bounds.contains(spot)) : crowd.total;
        return Math.max(listed, counted);
    }, [crowd, list, drawnBounds, showAll, mapBounds]);

    return {
        properties,
        mapProperties: crowd?.pins ?? matches,
        mapClusters: crowd?.clusters,
        matchCount,
        ...list,
        isLoading,
        isError,
        retry,
        isTextRelaxed: isTextDropped && list.listProperties.length > 0,
        isQueryUnmatched: isTextDropped,
    };
}
