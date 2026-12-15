import { useEffect, useState } from 'react';

/** Where the visitor is, asked once without high accuracy; a refusal simply leaves it unknown. */
export function useUserLocation() {
    const [userLocation, setUserLocation] = useState<[number, number] | null>(null);
    useEffect(() => {
        if (!('geolocation' in navigator)) return;
        navigator.geolocation.getCurrentPosition(
            (pos) => setUserLocation([pos.coords.latitude, pos.coords.longitude]),
            () => { /* denied: no location */ },
            { enableHighAccuracy: false, timeout: 5000, maximumAge: 600000 },
        );
    }, []);
    return userLocation;
}
