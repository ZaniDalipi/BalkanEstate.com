import { useCallback, useEffect, useRef, useState } from 'react';
import { useAppContext } from '@/src/app/providers/AppContext';
import { readMapView } from '@/src/features/map';
import { normalizeCountryKey } from '@/src/shared/geo/countries';
import type { Filters } from '@/src/shared/types/models';
import { readPosition } from '../../domain/mapPosition';
import { AREA_PARAM, readAreaParam } from '../../domain/drawnArea';
import { areaTarget, type MapTarget } from '../../domain/frameSearch';
import { countryTarget, locatePlace, type LocatePlace } from '../placeLookup';

const DRAW_HINT_MS = 8000;

/** Where the map should fly: a handed-over position, the link's place, or a newly chosen country. */
export function useMapTarget({ country, query }: Filters, locate: LocatePlace = locatePlace) {
    const { state, updateSearchPageState } = useAppContext();
    const { focusMapOnProperty } = state.searchPageState;
    const [flyToTarget, setFlyToTarget] = useState<MapTarget | null>(null);
    const [showDrawHint, setShowDrawHint] = useState(false);
    /** A position was handed over: neither a slower place lookup nor the visitor's location may replace it. */
    const hasExplicitFocus = useRef(false);

    useEffect(() => {
        if (!focusMapOnProperty) return;
        const { lat, lng, zoom = 18 } = focusMapOnProperty;
        hasExplicitFocus.current = true;
        setFlyToTarget({ center: [lat, lng], zoom });
        // A city-wide view (the city pages): suggest drawing an area.
        if (zoom <= 14) setShowDrawHint(true);
        updateSearchPageState({ focusMapOnProperty: null });
    }, [focusMapOnProperty, updateSearchPageState]);

    useEffect(() => {
        if (!showDrawHint) return;
        const timer = window.setTimeout(() => setShowDrawHint(false), DRAW_HINT_MS);
        return () => window.clearTimeout(timer);
    }, [showDrawHint]);

    // Move the map to the place the opening link names.
    useEffect(() => {
        // Back on this page the map reopens where it was left.
        if (hasExplicitFocus.current || readMapView()) return;
        const position = readPosition(window.location.search);
        const area = areaTarget(readAreaParam(new URLSearchParams(window.location.search).get(AREA_PARAM)));
        if (position || area) {
            hasExplicitFocus.current = true;
            setFlyToTarget(position ? { center: [position.lat, position.lng], zoom: position.zoom } : area);
        } else if (query) {
            const zoom = country === 'any' ? 13 : 12;
            void locate(query, country, zoom).then((place) => {
                if (place && !hasExplicitFocus.current) setFlyToTarget(place);
            });
        } else if (country !== 'any') {
            setFlyToTarget(countryTarget(country));
        }
        // Only for the link the page was opened with.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // A country chosen on the page: its city if one is typed, else the country.
    const previousCountry = useRef(country);
    useEffect(() => {
        const key = normalizeCountryKey(country);
        const hasChanged = previousCountry.current !== key;
        previousCountry.current = key;
        const whole = countryTarget(key);
        if (!hasChanged || !whole) return;
        if (!query.trim()) {
            setFlyToTarget(whole);
            return;
        }
        let isCurrent = true;
        void locatePlace(query, key, 12).then((place) => { if (isCurrent) setFlyToTarget(place ?? whole); });
        return () => { isCurrent = false; };
        // The text only says where in the new country to look.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [country]);

    const onFlyComplete = useCallback(() => setFlyToTarget(null), []);
    return { flyToTarget, flyTo: setFlyToTarget, onFlyComplete, hasExplicitFocus, showDrawHint, setShowDrawHint };
}
