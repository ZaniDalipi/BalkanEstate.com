/**
 * Builds the picker's map once — street and satellite layers, the draggable
 * pin with its popup and handlers, the resize watch — and takes it down on
 * unmount.
 */
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import '../../map/leafletDefaultIcon';
import { popupAddress } from '../../../domain/mapPicker';
import { createPickerMap, createSatelliteLayer, createStreetLayer } from '../../map/pickerLayers';
import { bindPinHandlers, type PinCallbacks } from '../../map/bindPinHandlers';
import { watchMapResize } from '../../map/watchMapResize';
import { sanitizeAttribute } from '@/src/shared/utils/sanitize';

interface Options {
    containerRef: React.RefObject<HTMLDivElement>;
    lat: number;
    lng: number;
    zoom: number;
    address: string;
    callbacks: PinCallbacks;
    t: (key: string) => string;
}

export const usePickerMap = ({ containerRef, lat, lng, zoom, address, callbacks, t }: Options) => {
    const mapRef = useRef<L.Map | null>(null);
    const markerRef = useRef<L.Marker | null>(null);
    const streetLayerRef = useRef<L.TileLayer | null>(null);
    const satelliteLayerRef = useRef<L.TileLayer | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    useEffect(() => {
        if (!containerRef.current || mapRef.current) return;

        const map = createPickerMap(containerRef.current, lat, lng, zoom);
        const streetLayer = createStreetLayer();
        const satelliteLayer = createSatelliteLayer();
        // Start with street layer
        streetLayer.addTo(map);
        streetLayerRef.current = streetLayer;
        satelliteLayerRef.current = satelliteLayer;

        const marker = L.marker([lat, lng], { draggable: true, autoPan: true }).addTo(map);
        marker.bindPopup(`<b>${t('search:map.dragToAdjust')}</b><br>${sanitizeAttribute(popupAddress(address))}`, { maxWidth: 220 }).openPopup();

        const cancelPendingDrag = bindPinHandlers(map, marker, callbacks, t, setIsDragging);
        mapRef.current = map;
        markerRef.current = marker;
        const stopResizeWatch = watchMapResize(map);

        return () => {
            cancelPendingDrag();
            stopResizeWatch();
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
                markerRef.current = null;
            }
        };
        // Built once on mount; later changes reach the map through usePinFollow
        // and the handlers through the callback refs.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return { mapRef, markerRef, streetLayerRef, satelliteLayerRef, isDragging };
};
