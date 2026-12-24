import { useCallback, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { rememberOpenedProperty } from '@/src/features/map';
import { generatePropertySlug } from '@/src/shared/utils/slug';
import type { Filters } from '@/src/shared/types/models';
import type { MapTarget } from '../../domain/frameSearch';
import { searchPlaces } from '../../domain/places';
import { applyQueryToFilters } from '../../domain/queryToFilters';
import type { Suggestion } from '../../domain/suggestion';
import { keepToPage } from '../../domain/searchCriteria';
import { framePlace, locatePlace, type LocatePlace } from '../placeLookup';

interface Options {
    filters: Filters;
    /** Starts the search the text describes. */
    search: (next: Filters) => void;
    flyTo: (target: MapTarget) => void;
    /** What the page is about: a sentence cannot turn a page for sale into one for rentals. */
    defaults: Filters;
    /** Finds a place the app's own gazetteer does not know. */
    locate?: LocatePlace;
}

/** Running what is typed or picked in the search box: the filters it names, then the place. */
export function usePlaceSearch({ filters, search, flyTo, defaults, locate = locatePlace }: Options) {
    const queryClient = useQueryClient();
    const [isSearchingLocation, setIsSearchingLocation] = useState(false);
    /** The latest search; an older one still looking for its place must not move the map. */
    const latest = useRef(0);

    const flyToSearched = useCallback(async (place: MapTarget, criteria: Filters) => {
        const run = latest.current;
        const target = await framePlace(queryClient, place, criteria);
        if (run === latest.current) flyTo(target);
    }, [queryClient, flyTo]);

    /**
     * The sentence is read first ("3 bed villa in Budva under 300k" moves the
     * filters and leaves "Budva"), then the app's own gazetteer, then the
     * geocoder. A place nobody knows is no error: the text search still runs.
     */
    const handleSearch = useCallback(async (text?: string) => {
        const run = ++latest.current;
        const query = (text || filters.query).trim();
        const { filters: read, parsed } = applyQueryToFilters(filters, query);
        const next = keepToPage(read, defaults);
        search(query ? next : { ...filters, query: '' });

        // "under 300k with a pool" names no place: the map stays.
        const placeName = query ? parsed.text.trim() : '';
        if (!placeName) return;

        const [known] = searchPlaces(placeName, { limit: 1, country: next.country !== 'any' ? next.country : undefined });
        const { lat, lng, zoom } = known?.place ?? {};
        if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
            await flyToSearched({ center: [lat, lng], zoom: zoom ?? 12 }, next);
            return;
        }
        setIsSearchingLocation(true);
        const place = await locate(placeName);
        if (run !== latest.current) return;
        setIsSearchingLocation(false);
        if (place) await flyToSearched(place, next);
    }, [filters, defaults, search, flyToSearched, locate]);

    const handleSelectSuggestion = useCallback((suggestion: Suggestion) => {
        if (suggestion.type === 'property') {
            const { property } = suggestion;
            rememberOpenedProperty(property.id);
            navigate(paths.property(generatePropertySlug(property)), { state: { property } });
            return;
        }
        if (suggestion.type === 'place') {
            latest.current += 1;
            setIsSearchingLocation(false);
            const { filters: read } = applyQueryToFilters(filters, suggestion.searchValue);
            const next = keepToPage(read, defaults);
            search(next);
            const { lat, lng, zoom = 12 } = suggestion;
            if (typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)) {
                void flyToSearched({ center: [lat, lng], zoom }, next);
            }
            return;
        }
        // 'query' and 'recent' are both "search for this text".
        void handleSearch(suggestion.type === 'query' ? suggestion.text : suggestion.title);
    }, [filters, defaults, search, handleSearch, flyToSearched]);

    return { isSearchingLocation, handleSearch, handleSelectSuggestion };
}
