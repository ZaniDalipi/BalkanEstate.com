import { useCallback, useEffect, useRef, useState } from 'react';
import type { Filters } from '@/types';
import type { Suggestion } from '@/src/features/search';
import { applyQueryToFilters, searchPlaces } from '@/src/features/search';
import { searchLocation, getZoomFromBoundingBox } from '@/services/osmService';
import { generatePropertySlug } from '@/utils/slug';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { rememberOpenedProperty } from '@/src/features/map';

type FlyTarget = { center: [number, number]; zoom: number };

interface RentalSearchBoxInput {
    filters: Filters;
    applyFilters: (next: Filters) => void;
    clearDrawnArea: () => void;
    flyToSearched: (target: FlyTarget, forFilters: Filters) => void;
}

/**
 * The rentals page's search box: the buy page's search, on rentals.
 *
 * The sentence is read first, so "2 bed furnished apartment in Tirana under
 * 600" moves the bedroom, furnishing, type and price filters and leaves
 * "Tirana" as the place to find. The app's own gazetteer answers from memory;
 * only a place it has never heard of goes to the geocoder (a street address).
 * A place that cannot be resolved is not an error: the filters are applied
 * and the text search stands.
 */
export function useRentalSearchBox({ filters, applyFilters, clearDrawnArea, flyToSearched }: RentalSearchBoxInput) {
    // True while the geocoder is asked about a place the gazetteer did not know.
    const [isSearchingLocation, setIsSearchingLocation] = useState(false);

    const handleSearch = useCallback(async (searchQuery?: string) => {
        const query = (typeof searchQuery === 'string' ? searchQuery : filters.query).trim();
        if (!query) {
            applyFilters({ ...filters, query: '' });
            clearDrawnArea();
            return;
        }

        const { filters: parsedFilters, parsed } = applyQueryToFilters(filters, query);
        // This tab is rentals: a sentence saying "for sale" moves every other
        // filter but never takes the visitor off the rent listings.
        const nextFilters: Filters = { ...parsedFilters, listingType: 'rent' };
        applyFilters(nextFilters);
        clearDrawnArea();

        // A sentence that was all filters ("furnished under 500") names no place.
        const placeQuery = parsed.text.trim();
        if (!placeQuery) return;

        const [local] = searchPlaces(placeQuery, {
            limit: 1,
            country: nextFilters.country !== 'any' ? nextFilters.country : undefined,
        });
        if (local && Number.isFinite(local.place.lat) && Number.isFinite(local.place.lng)) {
            flyToSearched({ center: [local.place.lat as number, local.place.lng as number], zoom: local.place.zoom }, nextFilters);
            return;
        }

        setIsSearchingLocation(true);
        try {
            const results = await searchLocation(placeQuery);
            if (results.length > 0) {
                const [best] = results;
                flyToSearched({ center: [Number(best.lat), Number(best.lon)], zoom: getZoomFromBoundingBox(best.boundingbox) }, nextFilters);
            }
        } finally {
            setIsSearchingLocation(false);
        }
    }, [filters, applyFilters, clearDrawnArea, flyToSearched]);

    /**
     * A row picked in the omnibox: a listing opens (the route a card opens),
     * a place flies the map, and a query or recent row runs as a search.
     */
    const handleSelectSuggestion = useCallback((suggestion: Suggestion) => {
        if (suggestion.type === 'property') {
            const property = suggestion.property;
            rememberOpenedProperty(property.id);
            navigate(paths.property(generatePropertySlug(property)), { state: { property } });
            return;
        }
        if (suggestion.type === 'place') {
            const { filters: parsedFilters } = applyQueryToFilters(filters, suggestion.searchValue);
            const nextFilters: Filters = { ...parsedFilters, listingType: 'rent' };
            applyFilters(nextFilters);
            clearDrawnArea(); // A picked place replaces any drawn area.
            if (Number.isFinite(suggestion.lat) && Number.isFinite(suggestion.lng)) {
                flyToSearched({ center: [suggestion.lat as number, suggestion.lng as number], zoom: suggestion.zoom ?? 12 }, nextFilters);
            }
            return;
        }
        void handleSearch(suggestion.type === 'query' ? suggestion.text : suggestion.title);
    }, [filters, applyFilters, clearDrawnArea, handleSearch, flyToSearched]);

    // A `?q=` arriving with the page is a search, not just a filter: the map
    // opens on the place linked to. Runs once, after the first render.
    const hasRunInitialQuery = useRef(false);
    useEffect(() => {
        if (hasRunInitialQuery.current) return;
        hasRunInitialQuery.current = true;
        const initialQuery = filters.query.trim();
        if (initialQuery) void handleSearch(initialQuery);
        // Mount-only: `handleSearch` is re-created on every filter change.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return { isSearchingLocation, handleSearch, handleSelectSuggestion };
}
