import { useCallback, useEffect, useRef, useState } from 'react';
import type { Filters, Property } from '@/types';
import type { FlyTarget, Suggestion } from '@/src/features/search';
import { applyQueryToFilters } from '@/src/features/search';
import { resolveVillaSearchTarget } from '../../data/villaSearchTarget';
import { VILLA_DEFAULTS, villaMarket, type VillaDeepLink, type VillaListingMode } from '../../domain/villaSearch';

interface VillaSearchBoxInput {
    filters: Filters;
    applyFilters: (next: Filters) => void;
    clearDrawnArea: () => void;
    setFlyToTarget: (target: FlyTarget) => void;
    flyToSearched: (target: FlyTarget, forFilters: Filters) => void;
    villas: Property[];
    reload: () => Promise<void>;
    listingMode: VillaListingMode;
    setListingMode: (mode: VillaListingMode) => void;
    deepLink: VillaDeepLink;
}

/**
 * The villas page's search box and destination chips.
 *
 * The sentence is read the way the buy and rent pages read it; the page stays
 * on luxury villas whatever it says, but the market it can honour (the tabs).
 * A search is also a reload of the collection, which makes it the error
 * state's "Try again". Where the map goes is `resolveVillaSearchTarget`'s
 * decision; a place it cannot find leaves the map where it was.
 */
export function useVillaSearchBox(input: VillaSearchBoxInput) {
    const { filters, applyFilters, clearDrawnArea, setFlyToTarget, flyToSearched, villas, reload, listingMode, setListingMode, deepLink } = input;
    // True while a searched place is still being resolved to a position.
    const [isSearchingLocation, setIsSearchingLocation] = useState(false);

    // Also wired straight to onClick, so the first argument is not always the query.
    const handleSearch = useCallback(async (searchQuery?: unknown) => {
        const query = (typeof searchQuery === 'string' ? searchQuery : filters.query).trim();
        void reload();
        if (!query) {
            applyFilters({ ...filters, query: '' });
            return;
        }

        const { filters: parsedFilters, parsed } = applyQueryToFilters(filters, query);
        applyFilters({ ...parsedFilters, ...VILLA_DEFAULTS });
        const nextMode = parsed.intent.listingType ?? listingMode;
        if (parsed.intent.listingType) setListingMode(parsed.intent.listingType);

        // A sentence that was all filters ("with a pool under 5000") names no place.
        const placeQuery = parsed.text.trim();
        if (!placeQuery) return;

        setIsSearchingLocation(true);
        try {
            const target = await resolveVillaSearchTarget(placeQuery, villas);
            if (!target) return;
            clearDrawnArea(); // A searched place replaces any drawn area.
            flyToSearched(target, { ...parsedFilters, ...VILLA_DEFAULTS, listingType: villaMarket(nextMode) });
        } finally {
            setIsSearchingLocation(false);
        }
    }, [filters, applyFilters, reload, villas, listingMode, setListingMode, clearDrawnArea, flyToSearched]);

    /** A destination chip: it knows where it is; clicking the active one clears it. */
    const handleDestinationSelect = useCallback((destination: { query: string; center: [number, number]; zoom: number }) => {
        const isActive = (filters.query ?? '').trim() === destination.query;
        applyFilters({ ...filters, query: isActive ? '' : destination.query });
        clearDrawnArea();
        if (!isActive) setFlyToTarget({ center: destination.center, zoom: destination.zoom });
    }, [filters, applyFilters, clearDrawnArea, setFlyToTarget]);

    /**
     * A row picked in the search box. A villa stays on this page and flies to
     * it (its town goes in the box); a place flies there; a query or recent
     * row runs as a search, which resolves the place itself.
     */
    const handleSuggestionClick = useCallback((suggestion: Suggestion) => {
        if (suggestion.type === 'property') {
            const { city, lat, lng } = suggestion.property;
            applyFilters({ ...filters, query: city });
            clearDrawnArea();
            if (Number.isFinite(lat) && Number.isFinite(lng)) setFlyToTarget({ center: [lat, lng], zoom: 15 });
            return;
        }
        if (suggestion.type === 'place') {
            const { filters: parsedFilters } = applyQueryToFilters(filters, suggestion.searchValue);
            applyFilters({ ...parsedFilters, ...VILLA_DEFAULTS });
            clearDrawnArea();
            if (Number.isFinite(suggestion.lat) && Number.isFinite(suggestion.lng)) {
                flyToSearched(
                    { center: [suggestion.lat as number, suggestion.lng as number], zoom: suggestion.zoom ?? 12 },
                    { ...parsedFilters, ...VILLA_DEFAULTS, listingType: villaMarket(listingMode) },
                );
            }
            return;
        }
        void handleSearch(suggestion.type === 'query' ? suggestion.text : suggestion.title);
    }, [filters, applyFilters, clearDrawnArea, setFlyToTarget, flyToSearched, handleSearch, listingMode]);

    // A `?destination=` without a position is still a search: the map opens on
    // the place linked to. Runs once.
    const hasRunInitialQuery = useRef(false);
    useEffect(() => {
        if (hasRunInitialQuery.current) return;
        hasRunInitialQuery.current = true;
        if (!deepLink.focus && deepLink.destination) void handleSearch(deepLink.destination);
        // Mount-only: `handleSearch` is re-created on every filter change.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return { isSearchingLocation, handleSearch, handleDestinationSelect, handleSuggestionClick };
}
