import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import type { TFunction } from 'i18next';
import type { FlyTarget } from '../../../domain/mapBounds';

type ShowToast = (message: string, type: 'success' | 'error') => void;

/** The first fix's message; position-unavailable stays silent (it retries, or there is nothing to say). */
const firstFixError = (error: GeolocationPositionError): string | null => {
    if (error.code === error.POSITION_UNAVAILABLE) return null;
    if (error.code === error.PERMISSION_DENIED) return 'Location access was denied.';
    if (error.code === error.TIMEOUT) return 'Location request timed out.';
    return 'Could not determine your location.';
};

/**
 * The visitor's position, for the "you are here" pin and the recentre button.
 *
 * Asked for once when the page opens. A high-accuracy request that cannot get
 * a fix yet (CoreLocation's "location unknown") is retried once with network
 * accuracy, and a 5-minute cached position is accepted so CoreLocation is not
 * woken on every page load. A position handed over by another page wins: the
 * fix is then not used. The recentre button asks again on the user's gesture,
 * so the pin can still be dropped after the first request was dismissed.
 */
export function useGeolocation(
    showToast: ShowToast,
    t: TFunction,
    setFlyToTarget: (target: FlyTarget) => void,
    skipGeolocationRef: MutableRefObject<boolean>,
) {
    const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
    const shownErrorToast = useRef(false);
    const showToastRef = useRef(showToast);
    showToastRef.current = showToast;

    useEffect(() => {
        if (!navigator.geolocation) return;
        const getLocation = (highAccuracy: boolean) => {
            navigator.geolocation.getCurrentPosition(
                ({ coords }) => {
                    if (!skipGeolocationRef.current) setUserLocation([coords.latitude, coords.longitude]);
                },
                (error) => {
                    if (highAccuracy && error.code === error.POSITION_UNAVAILABLE) return getLocation(false);
                    const message = firstFixError(error);
                    if (message && !shownErrorToast.current) {
                        shownErrorToast.current = true;
                        showToastRef.current(message, 'error');
                    }
                },
                { enableHighAccuracy: highAccuracy, timeout: 6000, maximumAge: 300000 },
            );
        };
        getLocation(true);
    }, [skipGeolocationRef]);

    const handleRecenterOnUser = useCallback(() => {
        if (userLocation) {
            setFlyToTarget({ center: userLocation, zoom: 14 });
            return;
        }
        if (!navigator.geolocation) {
            showToast(t('search:map.geolocationNotSupported', 'Geolocation is not supported by your browser.'), 'error');
            return;
        }
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                setUserLocation([coords.latitude, coords.longitude]);
                setFlyToTarget({ center: [coords.latitude, coords.longitude], zoom: 14 });
            },
            (error) => {
                let message = t('search:map.locationError', 'An error occurred while getting your location. Please try again.');
                if (error.code === error.PERMISSION_DENIED) {
                    message = t('search:map.locationPermissionDenied', 'Location permission denied. Please enable location access in your browser settings.');
                } else if (error.code === error.POSITION_UNAVAILABLE) {
                    message = t('search:map.locationUnavailable', 'Location information is unavailable. Please try again.');
                } else if (error.code === error.TIMEOUT) {
                    message = t('search:map.locationTimeout', 'Location request timed out. Please try again.');
                }
                showToast(message, 'error');
            },
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
        );
    }, [userLocation, showToast, t, setFlyToTarget]);

    return { userLocation, handleRecenterOnUser };
}
