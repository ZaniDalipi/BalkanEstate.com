import { useMemo } from 'react';
import type { Filters, Property } from '@/types';
import { filterAndSortProperties } from '@/utils/propertyUtils';
import { narrowToMapView } from '../../../domain/mapList';
import type { AreaBounds } from '../../../domain/mapBounds';
import { useFeatureMatches } from '../useFeatureMatches';

interface SearchResultsInput {
    properties: Property[];
    activeFilters: Filters;
    drawnBounds: AreaBounds | null;
    mapBounds: AreaBounds | null;
    /** Phone, after a reset: every match, whatever the map shows. */
    showAll: boolean;
    isLoading: boolean;
}

/**
 * What the map draws and what the list shows.
 *
 * The filters run first. When typed text matched nothing, the search is run
 * again without it: a street address is a place, not a word any listing
 * contains, so the map view becomes the search instead of an empty page over
 * an empty map. The map draws that set, and the list is drawn from the same
 * set narrowed to the drawn area or the view (`narrowToMapView`), so the two
 * always answer the same question. The narrowing waits for the data, so a
 * half-loaded list is not narrowed to nothing while the map starts up.
 */
export function useSearchResults({ properties, activeFilters, drawnBounds, mapBounds, showAll, isLoading }: SearchResultsInput) {
    // Listings the server found to have every amenity, read from the whole listing.
    const featureMatches = useFeatureMatches(activeFilters);
    const baseFilteredProperties = useMemo(
        () => filterAndSortProperties(properties, activeFilters, { featureMatches }),
        [properties, activeFilters, featureMatches],
    );

    const needsRelaxedText = baseFilteredProperties.length === 0 && activeFilters.query.trim() !== '';
    const relaxedProperties = useMemo(() => {
        if (!needsRelaxedText) return null;
        const relaxed = filterAndSortProperties(properties, { ...activeFilters, query: '' }, { featureMatches });
        return relaxed.length > 0 ? relaxed : null;
    }, [needsRelaxedText, properties, activeFilters, featureMatches]);

    const mapProperties = relaxedProperties ?? baseFilteredProperties;

    const { listProperties, fallbackLocation, outOfArea } = useMemo(
        () => narrowToMapView({ properties: mapProperties, drawnBounds, mapBounds, ready: !isLoading, showAll }),
        [mapProperties, drawnBounds, mapBounds, isLoading, showAll],
    );

    return {
        baseFilteredProperties,
        mapProperties,
        listProperties,
        fallbackLocation,
        outOfArea,
        /** The list answers a looser question than the one typed; the page says so. */
        isTextRelaxed: relaxedProperties !== null && listProperties.length > 0,
        /** The typed text matched no listing at all; the banner names it. */
        isQueryUnmatched: relaxedProperties !== null,
    };
}
