/** Pure rules of the map pin picker: popup text, how the map follows the pin, geolocation messages. */

/** An address shortened for the pin's popup. */
export const popupAddress = (address: string): string =>
    (address.length > 60 ? address.slice(0, 60) + '…' : address);

/** "Lat: 41.998100, Lng: 21.425400", as the popup shows a position. */
export const latLngLabel = (lat: number, lng: number): string =>
    `Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`;

export type PinFollow = { kind: 'fly' | 'pan' | 'jump'; popupDelayMs: number };

/**
 * How the map follows a pin moved from outside, by the metres it moved:
 * fly a long way, pan a short way, jump a tiny one — and open the popup once
 * the animation is over.
 */
export const pinFollow = (distanceMetres: number): PinFollow => {
    if (distanceMetres > 500) return { kind: 'fly', popupDelayMs: 900 };
    if (distanceMetres > 100) return { kind: 'pan', popupDelayMs: 550 };
    return { kind: 'jump', popupDelayMs: 0 };
};

/** The zoom a long fly lands on: never further out than street level. */
export const followZoom = (zoom: number): number => Math.max(zoom, 15);

/** The translation key explaining a failed geolocation, by its standard error code. */
export const geolocationMessageKey = (code: number): string => {
    switch (code) {
        case 1: return 'search:map.locationPermissionDenied'; // PERMISSION_DENIED
        case 2: return 'search:map.locationUnavailable'; // POSITION_UNAVAILABLE
        case 3: return 'search:map.locationTimeout'; // TIMEOUT
        default: return 'search:map.locationError';
    }
};

/** The flight to a place the seller chose (a search result, their own location). */
export const PICKED_PLACE_ZOOM = 16;
export const PICKED_PLACE_FLIGHT = { duration: 1.0, easeLinearity: 0.4 } as const;
