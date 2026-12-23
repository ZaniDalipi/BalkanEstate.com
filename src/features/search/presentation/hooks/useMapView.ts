import { useCallback, useMemo, useState } from 'react';
import type L from 'leaflet';
import type { MapPosition } from '../../domain/mapPosition';
import { parseBounds, serializeBounds } from '../mapBounds';
import { useLinkedPosition } from './useLinkedPosition';

interface Options {
    mapBoundsJSON: string | null;
    drawnBoundsJSON: string | null;
    setMapBoundsJSON: (json: string) => void;
    userLocation: [number, number] | null;
}

/** The area on screen: reported by the map at rest, kept in the link, and handed to the search. */
export function useMapView({ mapBoundsJSON, drawnBoundsJSON, setMapBoundsJSON, userLocation }: Options) {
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
        setMapBoundsJSON(serializeBounds(bounds));
    }, [setMapBoundsJSON]);

    return { mapBoundsJSON, drawnBoundsJSON, mapBounds, drawnBounds, mapCentre, mapZoom: position?.zoom ?? null, reportView };
}
