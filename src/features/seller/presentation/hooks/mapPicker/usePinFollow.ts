/**
 * Moves the pin and the map when the position changes from outside (a city
 * picked, coordinates typed), animated by how far it went — but never while
 * the seller is dragging the pin.
 */
import { useEffect } from 'react';
import L from 'leaflet';
import { followZoom, pinFollow, popupAddress } from '../../../domain/mapPicker';
import { useLatestRef } from '@/src/shared/hooks/useLatestRef';
import { sanitizeAttribute } from '@/src/shared/utils/sanitize';

interface Options {
    mapRef: React.MutableRefObject<L.Map | null>;
    markerRef: React.MutableRefObject<L.Marker | null>;
    lat: number;
    lng: number;
    zoom: number;
    address: string;
    isDragging: boolean;
    t: (key: string) => string;
}

export const usePinFollow = ({ mapRef, markerRef, lat, lng, zoom, address, isDragging, t }: Options) => {
    // The popup text follows the language, but a language change alone must not move the map.
    const tRef = useLatestRef(t);

    useEffect(() => {
        const marker = markerRef.current;
        const map = mapRef.current;
        if (!marker || !map || isDragging) return;

        const newLatLng = L.latLng(lat, lng);
        // Distance between the current and the new position, in metres
        const { kind, popupDelayMs } = pinFollow(marker.getLatLng().distanceTo(newLatLng));
        marker.setLatLng(newLatLng);

        if (kind === 'fly') {
            map.flyTo(newLatLng, followZoom(zoom), { duration: 0.8, easeLinearity: 0.4 });
        } else if (kind === 'pan') {
            map.panTo(newLatLng, { duration: 0.5 });
        } else {
            map.setView(newLatLng, map.getZoom(), { animate: false });
        }

        marker.setPopupContent(`<b>${tRef.current('search:map.dragToAdjust')}</b><br>${sanitizeAttribute(popupAddress(address))}`);

        // Open popup after animation (no resize needed)
        setTimeout(() => {
            if (markerRef.current) markerRef.current.openPopup();
        }, popupDelayMs);
    }, [lat, lng, address, zoom, isDragging, mapRef, markerRef, tRef]);
};
