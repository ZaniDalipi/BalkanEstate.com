/** Street or satellite tiles under the picker. */
import { useCallback, useState } from 'react';
import type L from 'leaflet';

export type MapLayerKind = 'street' | 'satellite';

export const useMapLayer = (
    mapRef: React.MutableRefObject<L.Map | null>,
    streetLayerRef: React.MutableRefObject<L.TileLayer | null>,
    satelliteLayerRef: React.MutableRefObject<L.TileLayer | null>,
) => {
    const [mapType, setMapType] = useState<MapLayerKind>('street');

    const showLayer = useCallback((next: MapLayerKind) => {
        setMapType(next);
        const map = mapRef.current;
        const street = streetLayerRef.current;
        const satellite = satelliteLayerRef.current;
        if (!map || !street || !satellite) return;
        const [off, on] = next === 'satellite' ? [street, satellite] : [satellite, street];
        if (map.hasLayer(off)) map.removeLayer(off);
        map.addLayer(on);
    }, [mapRef, streetLayerRef, satelliteLayerRef]);

    return { mapType, showLayer };
};
