import { useCallback } from 'react';
import type { AiSearchQuery, SearchPageState } from '@/types';
import { searchLocation } from '@/services/osmService';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { aiQueryToFilters, countryKeyFromAi } from '../../../domain/aiQueryToFilters';
import { rentHandoffState } from '../../../domain/rentHandoff';
import { countryBox, countryFlyTarget, countryName } from '../../../domain/countryTargets';
import { boxFromCorners, serializeBox, type FlyTarget } from '../../../domain/mapBounds';

/**
 * Apply what the AI assistant understood.
 *
 * Every criterion becomes a filter (`aiQueryToFilters`). A rental search is
 * answered on the rentals page, which starts from the same filters. Then the
 * map: a country flies to the country and searches its area; a city is
 * geocoded (with its country, for a better answer) and its box becomes both
 * the view and the searched area.
 */
export function useAiFilters(
    updateSearchPageState: (patch: Partial<SearchPageState>) => void,
    setFlyToTarget: (target: FlyTarget) => void,
) {
    return useCallback(async (aiQuery: AiSearchQuery) => {
        const filters = aiQueryToFilters(aiQuery);

        if (filters.listingType === 'rent') {
            updateSearchPageState({ isAiChatModalOpen: false });
            navigate(paths.rentals(filters.query ? { q: filters.query } : undefined), { state: rentHandoffState(filters) });
            return;
        }

        const countryKey = filters.country;
        const locationIsCountry = countryKeyFromAi(aiQuery.location) !== null;

        updateSearchPageState({ filters, activeFilters: filters, searchMode: 'manual', isAiChatModalOpen: false });
        updateSearchPageState({ isFiltersOpen: false });

        const flyToCountry = () => {
            const box = countryBox(countryKey);
            const target = countryFlyTarget(countryKey);
            if (!box || !target) return false;
            updateSearchPageState({ drawnBoundsJSON: serializeBox(box) });
            setFlyToTarget(target);
            return true;
        };

        if (locationIsCountry && countryKey !== 'any' && flyToCountry()) return;

        if (aiQuery.location && !locationIsCountry) {
            try {
                const query = countryKey !== 'any' && countryFlyTarget(countryKey)
                    ? `${aiQuery.location}, ${countryName(countryKey)}`
                    : aiQuery.location;
                const results = await searchLocation(query);
                if (results.length > 0) {
                    const [south, north, west, east] = results[0].boundingbox.map(Number);
                    const area = serializeBox(boxFromCorners([south, west], [north, east]));
                    updateSearchPageState({ mapBoundsJSON: area, drawnBoundsJSON: area });
                    setFlyToTarget({ center: [Number(results[0].lat), Number(results[0].lon)], zoom: 12 });
                }
            } catch {
                // The filters are applied; the map simply stays where it is.
            }
        } else if (countryKey !== 'any' && !aiQuery.location) {
            flyToCountry();
        }
    }, [updateSearchPageState, setFlyToTarget]);
}
