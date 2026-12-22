import { useMemo } from 'react';
import type L from 'leaflet';
import { useClosedProperties, useRealtimeProperties } from '@/src/features/properties/hooks';
import { filterAndSortProperties, mergeById } from '@/utils/propertyUtils';
import { initialFilters, type Filters } from '@/types';
import { useFeatureMatches } from '../../hooks/useFeatureMatches';
import { listInView } from '../listInView';
import { useSearchListings } from './useSearchListings';

interface View {
    mapBoundsJSON: string | null;
    mapBounds: L.LatLngBounds | null;
    drawnBounds: L.LatLngBounds | null;
    isMapShown: boolean;
    showAll: boolean;
}

/** What the page shows for a search: the map's pins and the list, always from the same matches. */
export function useSearchResults(criteria: Filters, view: View, enabled: boolean) {
    const { mapBoundsJSON, mapBounds, drawnBounds, isMapShown, showAll } = view;
    useRealtimeProperties();

    // Sold homes are fetched only once the sold filter asks for them.
    const wantsSold = (criteria.saleStatus ?? 'available') !== 'available';
    const { closedProperties, isLoadingClosed } = useClosedProperties(wantsSold, { listingType: 'sale' });
    const { listings, answeredIds, isPending, isError, retry } = useSearchListings(criteria, mapBoundsJSON, { isMapShown, enabled });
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
        const matches = filterAndSortProperties(properties, { ...criteria, query: '' }, { featureMatches });
        return matches.length > 0 ? matches : null;
    }, [needsRelaxedText, properties, criteria, featureMatches]);

    const mapProperties = relaxed ?? strict;
    const list = useMemo(
        () => listInView(mapProperties, { drawnBounds, mapBounds, showAll, isLoading }),
        [mapProperties, drawnBounds, mapBounds, showAll, isLoading],
    );

    return {
        properties,
        mapProperties,
        ...list,
        isLoading,
        isError,
        retry,
        isTextRelaxed: relaxed !== null && list.listProperties.length > 0,
        isQueryUnmatched: relaxed !== null,
    };
}
