import { useEffect, useState, type MutableRefObject } from 'react';
import type { SearchPageState } from '@/types';
import type { FlyTarget } from '../../../domain/mapBounds';

const DRAW_HINT_MS = 8000;
/** A hand-over at this zoom or wider is a city (explore cities), not a listing. */
const CITY_ZOOM = 14;

interface FocusHandoverInput {
    focusMapOnProperty: SearchPageState['focusMapOnProperty'];
    updateSearchPageState: (patch: Partial<SearchPageState>) => void;
    setFlyToTarget: (target: FlyTarget) => void;
    /** Set: a later geolocation fix must not move the map away from here. */
    skipGeolocationRef: MutableRefObject<boolean>;
    /** Set: the URL's place, looked up later, must not fly anywhere else. */
    hasExplicitFocusRef: MutableRefObject<boolean>;
}

/**
 * Another page handed over a position (a listing, a city from explore cities):
 * fly there (zoom 18 unless given), offer the draw hint for a city, and clear
 * the hand-over so it is acted on once.
 */
export function useFocusHandover({
    focusMapOnProperty, updateSearchPageState, setFlyToTarget, skipGeolocationRef, hasExplicitFocusRef,
}: FocusHandoverInput) {
    const [showDrawHint, setShowDrawHint] = useState(false);

    useEffect(() => {
        if (!focusMapOnProperty) return;
        skipGeolocationRef.current = true;
        hasExplicitFocusRef.current = true;
        setFlyToTarget({
            center: [focusMapOnProperty.lat, focusMapOnProperty.lng],
            zoom: focusMapOnProperty.zoom ?? 18,
        });
        if (focusMapOnProperty.zoom && focusMapOnProperty.zoom <= CITY_ZOOM) setShowDrawHint(true);
        updateSearchPageState({ focusMapOnProperty: null });
    }, [focusMapOnProperty, updateSearchPageState, setFlyToTarget, skipGeolocationRef, hasExplicitFocusRef]);

    useEffect(() => {
        if (!showDrawHint) return;
        const timer = setTimeout(() => setShowDrawHint(false), DRAW_HINT_MS);
        return () => clearTimeout(timer);
    }, [showDrawHint]);

    return { showDrawHint, setShowDrawHint };
}
