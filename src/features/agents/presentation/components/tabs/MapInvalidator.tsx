import React, { useEffect } from 'react';
import { useMap } from 'react-leaflet';

/** Fixes the map's size when it is shown in a container that changed (and on window resize). */
const MapInvalidator: React.FC = () => {
    const map = useMap();

    useEffect(() => {
        // Invalidate size after mount and when container might have changed
        const timer = setTimeout(() => {
            map.invalidateSize();
        }, 100);

        // Also invalidate on window resize
        const handleResize = () => map.invalidateSize();
        window.addEventListener('resize', handleResize);

        return () => {
            clearTimeout(timer);
            window.removeEventListener('resize', handleResize);
        };
    }, [map]);

    return null;
};

export default MapInvalidator;
