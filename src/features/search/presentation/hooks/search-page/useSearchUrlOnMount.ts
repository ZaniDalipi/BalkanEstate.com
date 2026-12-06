import { useEffect, useRef, type MutableRefObject } from 'react';
import type { Filters, SearchPageState } from '@/types';
import { searchLocation } from '@/services/osmService';
import { readMapView } from '@/src/features/map';
import { filtersFromUrl, readSearchUrl, urlCityLookup } from '../../../domain/searchUrl';
import { countryFlyTarget } from '../../../domain/countryTargets';
import type { FlyTarget } from '../../../domain/mapBounds';

interface UrlOnMountInput {
    filters: Filters;
    updateSearchPageState: (patch: Partial<SearchPageState>) => void;
    setFlyToTarget: (target: FlyTarget) => void;
    /** Set when a position was handed over: the URL's place then flies nowhere. */
    hasExplicitFocusRef: MutableRefObject<boolean>;
}

/**
 * Read the URL once, when the page opens (see `readSearchUrl`): apply its
 * place and type as filters and fly to it. A position handed over by another
 * page, or a map view remembered from before (back from a listing), wins over
 * the URL's place, including over a geocoder answer that arrives later.
 */
export function useSearchUrlOnMount(input: UrlOnMountInput) {
    // Read once, on mount: the values at that moment are the ones that count.
    const initial = useRef(input);

    useEffect(() => {
        const { filters, updateSearchPageState, setFlyToTarget, hasExplicitFocusRef } = initial.current;
        if (readMapView()) hasExplicitFocusRef.current = true;

        const intent = readSearchUrl(window.location.search);
        if (!intent) return;

        if (intent.kind === 'point') {
            if (!hasExplicitFocusRef.current) setFlyToTarget({ center: [intent.lat, intent.lng], zoom: intent.zoom });
            return;
        }

        const next = filtersFromUrl(filters, intent);
        updateSearchPageState({ filters: next, activeFilters: next });

        const lookup = urlCityLookup(intent);
        if (lookup) {
            searchLocation(lookup.query).then(results => {
                if (results.length > 0 && !hasExplicitFocusRef.current) {
                    setFlyToTarget({ center: [Number(results[0].lat), Number(results[0].lon)], zoom: lookup.zoom });
                }
            });
            return;
        }
        if (intent.country && !hasExplicitFocusRef.current) {
            const target = countryFlyTarget(intent.country);
            if (target) setFlyToTarget(target);
        }
    }, []);
}
