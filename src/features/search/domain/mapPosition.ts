/** Where the map is, as the link says it: `lat`, `lng`, `zoom`. */
export interface MapPosition {
    lat: number;
    lng: number;
    zoom: number;
}

/** A map centred this close to the visitor shows where they are. */
const OWN_PLACE_KM = 1;

/** Rounded to what the eye can see at that zoom, so the link stays short and steady. */
export function linkPosition({ lat, lng, zoom }: MapPosition): MapPosition {
    const decimals = zoom >= 15 ? 5 : zoom >= 11 ? 4 : 3;
    return { lat: Number(lat.toFixed(decimals)), lng: Number(lng.toFixed(decimals)), zoom: Number(zoom.toFixed(1)) };
}

export const isSamePosition = (a: MapPosition | null, b: MapPosition | null): boolean =>
    a?.lat === b?.lat && a?.lng === b?.lng && a?.zoom === b?.zoom;

/** A link must not give away where the visitor is. */
export function isOwnPlace({ lat, lng }: MapPosition, own: readonly [number, number] | null): boolean {
    if (!own) return false;
    const north = (lat - own[0]) * 111;
    const east = (lng - own[1]) * 111 * Math.cos((lat * Math.PI) / 180);
    return Math.hypot(north, east) < OWN_PLACE_KM;
}

/** The position in a link, or null unless it is a real spot on the map. */
export function readPosition(search: string): MapPosition | null {
    const params = new URLSearchParams(search);
    const number = (name: string) => (params.get(name)?.trim() ? Number(params.get(name)) : NaN);
    const [lat, lng] = [number('lat'), number('lng')];
    const zoom = params.has('zoom') ? number('zoom') : 18;
    const isReal = Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && zoom >= 0 && zoom <= 22;
    return isReal ? { lat, lng, zoom } : null;
}
