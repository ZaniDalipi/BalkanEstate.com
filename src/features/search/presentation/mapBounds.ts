import L from 'leaflet';

/** Leaflet bounds as the JSON the search state and saved searches keep. */
export const serializeBounds = (bounds: L.LatLngBounds): string => {
    const sw = bounds.getSouthWest();
    const ne = bounds.getNorthEast();
    return JSON.stringify({
        _southWest: { lat: sw.lat, lng: sw.lng },
        _northEast: { lat: ne.lat, lng: ne.lng },
    });
};

export const parseBounds = (json: string | null): L.LatLngBounds | null => {
    if (!json) return null;
    try {
        const parsed = JSON.parse(json);
        return L.latLngBounds(parsed._southWest, parsed._northEast);
    } catch {
        return null;
    }
};
