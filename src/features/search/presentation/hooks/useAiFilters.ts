import { useCallback } from 'react';
import L from 'leaflet';
import { useAppContext } from '@/context/AppContext';
import { searchLocation } from '@/services/osmService';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import type { AiSearchQuery, Filters } from '@/types';
import { aiQueryToFilters, countryKeyFromAi } from '../../ai/aiQueryToFilters';
import { rentHandoffState } from '../../ai/rentHandoff';
import type { MapTarget } from '../../frameSearch';
import { serializeBounds } from '../mapBounds';
import { countryTarget } from '../placeLookup';

interface Options {
    applyFilters: (next: Filters) => void;
    flyTo: (target: MapTarget) => void;
}

/** Turns what the AI understood into filters, and shows the place it names. */
export function useAiFilters({ applyFilters, flyTo }: Options) {
    const { updateSearchPageState } = useAppContext();

    const showCountry = useCallback((country: string) => {
        const target = countryTarget(country);
        if (!target) return;
        const [southWest, northEast] = BALKAN_COUNTRIES[country].bounds;
        updateSearchPageState({ drawnBoundsJSON: serializeBounds(L.latLngBounds(southWest, northEast)) });
        flyTo(target);
    }, [updateSearchPageState, flyTo]);

    const showPlace = useCallback(async (location: string, country: string) => {
        const countryName = BALKAN_COUNTRIES[country]?.name;
        // A place the geocoder does not know: the filters still search for it.
        const [best] = await searchLocation(countryName ? `${location}, ${countryName}` : location).catch(() => []);
        if (!best) return;
        const [south, north, west, east] = best.boundingbox.map(Number);
        const area = serializeBounds(L.latLngBounds([south, west], [north, east]));
        updateSearchPageState({ mapBoundsJSON: area, drawnBoundsJSON: area });
        flyTo({ center: [Number(best.lat), Number(best.lon)], zoom: 12 });
    }, [updateSearchPageState, flyTo]);

    return useCallback(async (aiQuery: AiSearchQuery) => {
        const next = aiQueryToFilters(aiQuery);
        // This page only holds homes for sale; rentals start from the same filters.
        if (next.listingType === 'rent') {
            updateSearchPageState({ isAiChatModalOpen: false });
            navigate(paths.rentals(next.query ? { q: next.query } : undefined), { state: rentHandoffState(next) });
            return;
        }
        applyFilters(next);
        updateSearchPageState({ searchMode: 'manual', isAiChatModalOpen: false, isFiltersOpen: false });

        const isCountryNamed = countryKeyFromAi(aiQuery.location) !== null;
        if (aiQuery.location && !isCountryNamed) await showPlace(aiQuery.location, next.country);
        else if (next.country !== 'any') showCountry(next.country);
    }, [applyFilters, updateSearchPageState, showPlace, showCountry]);
}
