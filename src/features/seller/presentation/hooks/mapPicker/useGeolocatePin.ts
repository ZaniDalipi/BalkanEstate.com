/**
 * Puts the pin where the user is: the "my location" button, and the optional
 * look-up on mount. One implementation for both; the button asks for a fresh
 * fix and explains failures, the automatic one accepts a five-minute-old fix
 * and fails silently (the seller can still drop the pin by hand).
 */
import { useCallback, useEffect, useState } from 'react';
import type L from 'leaflet';
import { reverseGeocode } from '@/src/infrastructure/geo/osmService';
import { geolocationMessageKey, PICKED_PLACE_FLIGHT, PICKED_PLACE_ZOOM } from '../../../domain/mapPicker';
import type { PinCallbacks } from '../../map/bindPinHandlers';

interface Options {
    mapRef: React.MutableRefObject<L.Map | null>;
    callbacks: Pick<PinCallbacks, 'onLocationChange' | 'onAddressChange'>;
    setSearchQuery: (query: string) => void;
    autoDetect?: boolean;
    t: (key: string) => string;
}

export const useGeolocatePin = ({ mapRef, callbacks, setSearchQuery, autoDetect, t }: Options) => {
    const [isGettingLocation, setIsGettingLocation] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);

    const locate = useCallback((maximumAge: number, onFailure: (code: number) => void) => {
        setIsGettingLocation(true);
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                callbacks.onLocationChange.current(latitude, longitude);
                mapRef.current?.flyTo([latitude, longitude], PICKED_PLACE_ZOOM, { ...PICKED_PLACE_FLIGHT });

                if (callbacks.onAddressChange.current) {
                    try {
                        const result = await reverseGeocode(latitude, longitude);
                        if (result) {
                            callbacks.onAddressChange.current?.(result.display_name);
                            setSearchQuery(result.display_name);
                        }
                    } catch {
                        // The pin is placed; only the address is missing.
                    }
                }
                setIsGettingLocation(false);
            },
            (error) => {
                setIsGettingLocation(false);
                onFailure(error.code);
            },
            { enableHighAccuracy: true, timeout: 10000, maximumAge },
        );
    }, [callbacks, mapRef, setSearchQuery]);

    // Auto-detect on mount when asked (no saved location yet), after a short
    // delay so the map is fully initialised.
    useEffect(() => {
        if (!autoDetect || !navigator.geolocation) return;
        const timer = setTimeout(() => locate(300000, () => {}), 300);
        return () => clearTimeout(timer);
        // Only when autoDetect changes, as before; `locate` reads its callbacks through refs.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [autoDetect]);

    const locateNow = useCallback(() => {
        if (!navigator.geolocation) {
            setLocationError(t('search:map.geolocationNotSupported'));
            return;
        }
        setLocationError(null);
        locate(0, (code) => setLocationError(t(geolocationMessageKey(code))));
    }, [locate, t]);

    return { isGettingLocation, locationError, setLocationError, locateNow };
};
