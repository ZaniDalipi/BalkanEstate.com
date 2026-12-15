import { useEffect, useRef } from 'react';
import type { Filters } from '@/types';
import { normalizeCountryKey } from '@/src/shared/geo/countries';
import { searchLocation } from '@/services/osmService';
import { countryFlyTarget, countryName } from '../../../domain/countryTargets';
import type { FlyTarget } from '../../../domain/mapBounds';

/**
 * When the country filter changes to a listed country (a card's country link,
 * the URL), fly there: to the typed city in it when the geocoder finds one
 * (zoom 12), to the country's centre otherwise.
 */
export function useCountryFly(filters: Filters, setFlyToTarget: (target: FlyTarget) => void) {
    const prevCountryRef = useRef<string>(filters.country);

    useEffect(() => {
        const current = filters.country ? normalizeCountryKey(filters.country) : '';
        const changed = prevCountryRef.current !== current;
        prevCountryRef.current = current;
        if (!changed || !current || current === 'any') return;

        const target = countryFlyTarget(current);
        if (!target) return;
        if (!filters.query?.trim()) {
            setFlyToTarget(target);
            return;
        }
        searchLocation(`${filters.query}, ${countryName(current)}`).then(results => {
            setFlyToTarget(results.length > 0
                ? { center: [Number(results[0].lat), Number(results[0].lon)], zoom: 12 }
                : target);
        });
    }, [filters.country, filters.query, setFlyToTarget]);
}
