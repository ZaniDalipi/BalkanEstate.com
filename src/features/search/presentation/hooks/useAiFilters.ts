import { useCallback } from 'react';
import L from 'leaflet';
import { useAppContext } from '@/src/app/providers/AppContext';
import { searchLocation } from '@/src/infrastructure/geo/osmService';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import type { AiSearchQuery, Filters } from '@/src/shared/types/models';
import { aiQueryToFilters, countryKeyFromAi } from '../../domain/aiQueryToFilters';
import type { MapTarget } from '../../domain/frameSearch';
import { serializeBounds } from '../mapBounds';
import { openRentals } from '../openSearch';
import type { SetDrawnArea } from './useDrawnArea';
import { countryTarget } from '../placeLookup';

interface Options {
    applyFilters: (next: Filters) => void;
    flyTo: (target: MapTarget) => void;
    setDrawnArea: SetDrawnArea;
}

/** Turns what the AI understood into filters, and shows the place it names. */
export function useAiFilters({ applyFilters, flyTo, setDrawnArea }: Options) {
    const { updateSearchPageState } = useAppContext();

    const showCountry = useCallback((country: string) => {
        const target = countryTarget(country);
        if (!target) return;
        const [southWest, northEast] = BALKAN_COUNTRIES[country].bounds;
        // Part of the search just made, not a step of its own.
        setDrawnArea(serializeBounds(L.latLngBounds(southWest, northEast)), 'replace');
        flyTo(target);
    }, [setDrawnArea, flyTo]);

    const showPlace = useCallback(async (location: string, country: string) => {
        const countryName = BALKAN_COUNTRIES[country]?.name;
        // A place the geocoder does not know: the filters still search for it.
        const [best] = await searchLocation(countryName ? `${location}, ${countryName}` : location).catch(() => []);
        if (!best) return;
        const [south, north, west, east] = best.boundingbox.map(Number);
        const area = serializeBounds(L.latLngBounds([south, west], [north, east]));
        updateSearchPageState({ mapBoundsJSON: area });
        setDrawnArea(area, 'replace');
        flyTo({ center: [Number(best.lat), Number(best.lon)], zoom: 12 });
    }, [updateSearchPageState, setDrawnArea, flyTo]);

    return useCallback(async (aiQuery: AiSearchQuery) => {
        const next = aiQueryToFilters(aiQuery);
        // This page only holds homes for sale; rentals start from the same filters.
        if (next.listingType === 'rent') {
            updateSearchPageState({ isAiChatModalOpen: false });
            openRentals(next);
            return;
        }
        applyFilters(next);
        updateSearchPageState({ searchMode: 'manual', isAiChatModalOpen: false, isFiltersOpen: false });

        const isCountryNamed = countryKeyFromAi(aiQuery.location) !== null;
        if (aiQuery.location && !isCountryNamed) await showPlace(aiQuery.location, next.country);
        else if (next.country !== 'any') showCountry(next.country);
    }, [applyFilters, updateSearchPageState, showPlace, showCountry]);
}
