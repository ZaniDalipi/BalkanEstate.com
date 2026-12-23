import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import type { MapTarget } from '../../domain/frameSearch';

type ShowToast = (message: string, type: 'success' | 'error') => void;

interface Options {
    flyTo: (target: MapTarget) => void;
    showToast: ShowToast;
    /** A position was handed to the page; the visitor's own must not replace it. */
    hasExplicitFocus: RefObject<boolean>;
    /** Say nothing when the visitor's position is not available on opening. */
    isQuiet?: boolean;
}

/** The visitor's position: asked for once on opening, and again by the locate button. */
export function useUserLocation({ flyTo, showToast, hasExplicitFocus, isQuiet = false }: Options) {
    const { t } = useTranslation(['search']);
    const tRef = useRef(t);
    tRef.current = t;
    const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

    useEffect(() => {
        let isMounted = true;
        const locate = (enableHighAccuracy: boolean) => navigator.geolocation?.getCurrentPosition(
            ({ coords }) => {
                if (isMounted && !hasExplicitFocus.current) setUserLocation([coords.latitude, coords.longitude]);
            },
            (error) => {
                if (!isMounted) return;
                if (error.code === error.POSITION_UNAVAILABLE) {
                    // No GPS fix yet: the network's rough position resolves faster.
                    if (enableHighAccuracy) locate(false);
                    return;
                }
                if (isQuiet) return;
                showToast(error.code === error.PERMISSION_DENIED
                    ? tRef.current('search:locationDenied', 'Location access was denied.')
                    : tRef.current('search:locationTimeout', 'Location request timed out.'), 'error');
            },
            // A 5-minute-old position will do: a fresh fix on every page load often fails on iOS.
            { enableHighAccuracy, timeout: 6000, maximumAge: 300000 },
        );
        locate(true);
        return () => { isMounted = false; };
    }, [showToast, hasExplicitFocus, isQuiet]);

    const handleRecenterOnUser = useCallback(() => {
        if (userLocation) {
            flyTo({ center: userLocation, zoom: 14 });
            return;
        }
        // On a tap the browser asks again, even if the first request was dismissed.
        if (!navigator.geolocation) {
            showToast(t('search:map.geolocationNotSupported', 'Geolocation is not supported by your browser.'), 'error');
            return;
        }
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                const center: [number, number] = [coords.latitude, coords.longitude];
                setUserLocation(center);
                flyTo({ center, zoom: 14 });
            },
            (error) => {
                const reasons = {
                    [error.PERMISSION_DENIED]: t('search:map.locationPermissionDenied', 'Location permission denied. Please enable location access in your browser settings.'),
                    [error.POSITION_UNAVAILABLE]: t('search:map.locationUnavailable', 'Location information is unavailable. Please try again.'),
                    [error.TIMEOUT]: t('search:map.locationTimeout', 'Location request timed out. Please try again.'),
                };
                showToast(reasons[error.code] ?? t('search:map.locationError', 'An error occurred while getting your location. Please try again.'), 'error');
            },
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
        );
    }, [userLocation, flyTo, showToast, t]);

    return { userLocation, handleRecenterOnUser };
}
