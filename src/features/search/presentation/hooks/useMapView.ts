import { useCallback, useMemo, useState } from 'react';
import type L from 'leaflet';
import { useAppContext } from '@/context/AppContext';
import type { MapPosition } from '../../domain/mapPosition';
import { parseBounds, serializeBounds } from '../mapBounds';
import { useLinkedPosition } from './useLinkedPosition';

/** The area on screen: reported by the map at rest, kept in the link, and handed to the search. */
export function useMapView(userLocation: [number, number] | null) {
    const { state, updateSearchPageState } = useAppContext();
    const { mapBoundsJSON, drawnBoundsJSON } = state.searchPageState;
    const [position, setPosition] = useState<MapPosition | null>(null);
    useLinkedPosition(position, userLocation);

    const mapBounds = useMemo(() => parseBounds(mapBoundsJSON), [mapBoundsJSON]);
    const drawnBounds = useMemo(() => parseBounds(drawnBoundsJSON), [drawnBoundsJSON]);
    /** Breaks ties between same-named places: the "Bar" on screen, not one four countries away. */
    const mapCentre = useMemo(() => {
        const centre = mapBounds?.getCenter();
        return centre ? { lat: centre.lat, lng: centre.lng } : null;
    }, [mapBounds]);

    const reportView = useCallback((bounds: L.LatLngBounds, center: L.LatLng, zoom: number) => {
        setPosition({ lat: center.lat, lng: center.lng, zoom });
        updateSearchPageState({ mapBoundsJSON: serializeBounds(bounds) });
    }, [updateSearchPageState]);

    return { mapBoundsJSON, drawnBoundsJSON, mapBounds, drawnBounds, mapCentre, mapZoom: position?.zoom ?? null, reportView };
}
