/**
 * The picker's pin behaviour, bound once when the map is built: tap the map or
 * drop the pin to move it, follow it while it is dragged, look its address up,
 * and report the settled zoom.
 */
import type L from 'leaflet';
import { reverseGeocode } from '@/src/infrastructure/geo/osmService';
import { latLngLabel } from '../../domain/mapPicker';

export interface PinCallbacks {
    onLocationChange: React.MutableRefObject<(lat: number, lng: number) => void>;
    onAddressChange: React.MutableRefObject<((address: string) => void) | undefined>;
    onZoomChange: React.MutableRefObject<((zoom: number) => void) | undefined>;
}

/** Binds the handlers; returns what to cancel when the map goes away. */
export const bindPinHandlers = (
    map: L.Map,
    marker: L.Marker,
    callbacks: PinCallbacks,
    t: (key: string) => string,
    setIsDragging: (dragging: boolean) => void,
): (() => void) => {
    // Counts pin moves so a reverse geocode that resolves late can tell whether
    // it is still describing where the pin is.
    let latestMove = 0;

    // Shared logic for moving the marker to a new position, used by both
    // marker drag-end and map click (tap-to-pin, like Google Maps).
    const moveMarkerTo = async (newLat: number, newLng: number) => {
        // Any pin is accepted: the address the seller means is the one they drop
        // the marker on, whatever city they picked from the list.
        marker.setLatLng([newLat, newLng]);
        // Coordinates go out first and synchronously, so the caller's latitude
        // and longitude fields are already showing the new pin before the
        // address lookup below has even started.
        callbacks.onLocationChange.current(newLat, newLng);
        marker.setPopupContent(`<b>${t('search:map.locationSet')}</b><br>${latLngLabel(newLat, newLng)}`);
        marker.openPopup();

        // Reverse geocode to get address for the new pin location
        const move = ++latestMove;
        if (callbacks.onAddressChange.current) {
            try {
                const result = await reverseGeocode(newLat, newLng);
                // A lookup that comes back after the pin has moved on describes the
                // wrong place, so drop it rather than overwrite the current address.
                if (result && move === latestMove) {
                    // Use the full display_name to preserve complete location information
                    callbacks.onAddressChange.current?.(result.display_name);
                }
            } catch {
                // The pin stays where it was dropped; only the address is missing.
            }
        }
    };

    let dragFrame: number | null = null;
    let pendingDrag: L.LatLng | null = null;
    const flushDrag = () => {
        dragFrame = null;
        if (!pendingDrag) return;
        callbacks.onLocationChange.current(pendingDrag.lat, pendingDrag.lng);
        pendingDrag = null;
    };
    const cancelPendingDrag = () => {
        if (dragFrame !== null) {
            cancelAnimationFrame(dragFrame);
            dragFrame = null;
        }
        pendingDrag = null;
    };

    marker.on('dragstart', () => {
        setIsDragging(true);
    });

    marker.on('dragend', (e) => {
        const position = (e.target as L.Marker).getLatLng();
        // The drop is authoritative: drop any frame still queued from the drag so
        // it cannot land after this position.
        cancelPendingDrag();
        setIsDragging(false);
        void moveMarkerTo(position.lat, position.lng);
    });

    marker.on('drag', (e) => {
        const position = (e.target as L.Marker).getLatLng();
        marker.setPopupContent(`<b>${t('search:map.dragging')}</b><br>${latLngLabel(position.lat, position.lng)}`);
        // Report the position while the pin is still moving, so the caller's
        // coordinate fields follow the marker instead of waiting for the drop.
        // Dragging fires per mouse move, which is more often than a form needs
        // to re-render, so the write-through is coalesced to one per frame.
        pendingDrag = position;
        if (dragFrame === null) {
            dragFrame = requestAnimationFrame(flushDrag);
        }
    });

    // Tap/click anywhere on the map to move the marker there, like pinning in Google Maps
    map.on('click', (e: L.LeafletMouseEvent) => {
        void moveMarkerTo(e.latlng.lat, e.latlng.lng);
    });

    // `zoomend`, not `zoom`: the level is reported once the user has settled on
    // it, not for every intermediate frame of a pinch or a wheel spin.
    map.on('zoomend', () => {
        callbacks.onZoomChange.current?.(map.getZoom());
    });

    return cancelPendingDrag;
};
