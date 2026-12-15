import { useCallback, useState } from 'react';
import type { Filters, Property, SearchPageState } from '@/types';
import { getZoomFromBoundingBox, searchLocation } from '@/services/osmService';
import { filterProperties } from '@/utils/propertyUtils';
import { generatePropertySlug } from '@/utils/slug';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { rememberOpenedProperty } from '@/src/features/map';
import { applyQueryToFilters } from '../../../domain/queryToFilters';
import { frameSearchTarget } from '../../../domain/frameSearch';
import { searchPlaces } from '../../../domain/places';
import type { Suggestion } from '../../../domain/suggestion';
import type { FlyTarget } from '../../../domain/mapBounds';

interface SearchBoxInput {
    filters: Filters;
    properties: Property[];
    updateSearchPageState: (patch: Partial<SearchPageState>) => void;
    setFlyToTarget: (target: FlyTarget) => void;
    setShowAllOnMobile: (showAll: boolean) => void;
}

/** A place with coordinates, from the gazetteer or a suggestion row. */
const hasPoint = (lat: number | null | undefined, lng: number | null | undefined): lat is number =>
    Number.isFinite(lat) && Number.isFinite(lng);

/**
 * The search box: run what is typed, or act on a picked row.
 *
 * A sentence is read first, so "3 bed villa in Budva under 300k" sets the
 * bedroom, type and price filters and leaves "Budva" as the place to find.
 * The app's own gazetteer is asked before the geocoder: a known place flies
 * the map with no network round trip. A place nobody can resolve is not an
 * error: the filters are applied and the text search runs. Wherever the map
 * flies, it is widened until the listings around the place are in view
 * (`frameSearchTarget`), and the list follows the map from then on.
 */
export function useSearchBox({ filters, properties, updateSearchPageState, setFlyToTarget, setShowAllOnMobile }: SearchBoxInput) {
    const [isSearchingLocation, setIsSearchingLocation] = useState(false);

    const flyToSearched = useCallback((target: FlyTarget, forFilters: Filters) => {
        setShowAllOnMobile(false);
        setFlyToTarget(frameSearchTarget(target, filterProperties(properties, forFilters)) ?? target);
    }, [properties, setFlyToTarget, setShowAllOnMobile]);

    const handleSearch = useCallback(async (searchQuery?: string) => {
        const query = (searchQuery || filters.query).trim();
        if (!query) {
            const cleared = { ...filters, query: '' };
            updateSearchPageState({ filters: cleared, activeFilters: cleared, drawnBoundsJSON: null });
            return;
        }

        const { filters: next, parsed } = applyQueryToFilters(filters, query);
        updateSearchPageState({ filters: next, activeFilters: next, drawnBoundsJSON: null });

        // A sentence that was all filters ("under 300k with a pool") names no place.
        const placeQuery = parsed.text.trim();
        if (!placeQuery) return;

        const [local] = searchPlaces(placeQuery, { limit: 1, country: next.country !== 'any' ? next.country : undefined });
        if (local && hasPoint(local.place.lat, local.place.lng)) {
            flyToSearched({ center: [local.place.lat, local.place.lng as number], zoom: local.place.zoom }, next);
            return;
        }

        setIsSearchingLocation(true);
        const results = await searchLocation(placeQuery);
        setIsSearchingLocation(false);
        if (results.length > 0) {
            const [best] = results;
            flyToSearched({ center: [Number(best.lat), Number(best.lon)], zoom: getZoomFromBoundingBox(best.boundingbox) }, next);
        }
    }, [filters, updateSearchPageState, flyToSearched]);

    /** A place flies the map, a listing opens, a query or a recent search is run. */
    const handleSelectSuggestion = useCallback((suggestion: Suggestion) => {
        if (suggestion.type === 'property') {
            // The same route a listing card opens.
            const property = suggestion.property;
            rememberOpenedProperty(property.id);
            navigate(paths.property(generatePropertySlug(property)), { state: { property } });
            return;
        }
        if (suggestion.type === 'place') {
            const { filters: next } = applyQueryToFilters(filters, suggestion.searchValue);
            // A picked place replaces any drawn area.
            updateSearchPageState({ filters: next, activeFilters: next, drawnBoundsJSON: null });
            setShowAllOnMobile(false);
            if (hasPoint(suggestion.lat, suggestion.lng)) {
                flyToSearched({ center: [suggestion.lat, suggestion.lng as number], zoom: suggestion.zoom ?? 12 }, next);
            }
            return;
        }
        void handleSearch(suggestion.type === 'query' ? suggestion.text : suggestion.title);
    }, [filters, updateSearchPageState, handleSearch, flyToSearched, setShowAllOnMobile]);

    return { isSearchingLocation, handleSearch, handleSelectSuggestion };
}
