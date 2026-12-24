import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { listingsNamed, useListingsPage, VILLA_DEFAULTS } from '@/src/features/search/search.page';
import type { Suggestion } from '@/src/features/search';
import type { Filters } from '@/src/shared/types/models';
import { resolveVillaSearchTarget } from '../flows/villaSearchTarget';

interface Destination {
    query: string;
    center: [number, number];
    zoom: number;
}

/** A villa arrives with its neighbourhood around it. */
const ONE_VILLA_ZOOM = 15;

/** The villas page: the shared search, on luxury villas in both markets until one is chosen. */
export function useVillaSearch() {
    const queryClient = useQueryClient();
    // A development ("Rolling Hills") is in no gazetteer, but its villas say where it is.
    const locate = useCallback(async (query: string) => (
        resolveVillaSearchTarget(query, await listingsNamed(queryClient, query, VILLA_DEFAULTS))
    ), [queryClient]);
    const page = useListingsPage({ defaults: VILLA_DEFAULTS, opensOn: 'list', locate });
    const { filters, applyFilters, clearDrawnArea, flyTo, handleFilterChange, handleSelectSuggestion } = page;

    /** A villa picked in the box is shown among the others, not opened. */
    const handleSuggestionClick = useCallback((suggestion: Suggestion) => {
        if (suggestion.type !== 'property') {
            handleSelectSuggestion(suggestion);
            return;
        }
        const { city, lat, lng } = suggestion.property;
        applyFilters({ ...filters, query: city });
        clearDrawnArea();
        if (Number.isFinite(lat) && Number.isFinite(lng)) flyTo({ center: [lat, lng], zoom: ONE_VILLA_ZOOM });
    }, [filters, applyFilters, clearDrawnArea, flyTo, handleSelectSuggestion]);

    /** A destination chip: it knows where it is, and a second click turns it off. */
    const handleDestinationSelect = useCallback(({ query, center, zoom }: Destination) => {
        const isActive = filters.query.trim() === query;
        applyFilters({ ...filters, query: isActive ? '' : query });
        clearDrawnArea();
        if (!isActive) flyTo({ center, zoom });
    }, [filters, applyFilters, clearDrawnArea, flyTo]);

    const handleListingModeChange = useCallback((mode: Filters['listingType']) => handleFilterChange('listingType', mode), [handleFilterChange]);

    return { ...page, handleSuggestionClick, handleDestinationSelect, listingMode: filters.listingType, handleListingModeChange };
}
