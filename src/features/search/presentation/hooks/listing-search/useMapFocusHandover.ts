import { useEffect } from 'react';
import type { SearchPageState } from '@/types';
import type { FlyTarget } from '../../../domain/mapBounds';
import type { MobileView } from './useSearchLayout';

/**
 * "View on map" from a listing: fly to the home (street zoom unless it says
 * otherwise), show the map on a phone, and clear the request so it runs once.
 */
export function useMapFocusHandover(
    focus: SearchPageState['focusMapOnProperty'],
    updateSearchPageState: (patch: Partial<SearchPageState>) => void,
    setFlyToTarget: (target: FlyTarget) => void,
    setMobileView: (view: MobileView) => void,
) {
    useEffect(() => {
        if (!focus) return;
        setFlyToTarget({ center: [focus.lat, focus.lng], zoom: focus.zoom ?? 18 });
        if (window.innerWidth < 768) setMobileView('map');
        updateSearchPageState({ focusMapOnProperty: null });
    }, [focus, updateSearchPageState, setFlyToTarget, setMobileView]);
}
