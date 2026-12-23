/** The area drawn on the map, as the link says it: `area=south,west,north,east`. */
export const AREA_PARAM = 'area';

/** Metres, not millimetres: the link stays short. */
const DECIMALS = 5;

interface Corners {
    _southWest: { lat: number; lng: number };
    _northEast: { lat: number; lng: number };
}

const isReal = ([south, west, north, east]: number[]): boolean =>
    [south, north].every((lat) => Math.abs(lat) <= 90) && [west, east].every((lng) => Math.abs(lng) <= 180) && south < north && west < east;

/** The area in a link, as the JSON the map and saved searches keep; null unless it is a real one. */
export function readAreaParam(raw: string | null): string | null {
    const edges = (raw ?? '').split(',').map((edge) => (edge.trim() ? Number(edge) : NaN));
    if (edges.length !== 4 || !isReal(edges)) return null;
    const [south, west, north, east] = edges;
    const corners: Corners = { _southWest: { lat: south, lng: west }, _northEast: { lat: north, lng: east } };
    return JSON.stringify(corners);
}

/** That JSON as a link says it; null when it is no area. */
export function writeAreaParam(json: string | null): string | null {
    if (!json) return null;
    try {
        const { _southWest: sw, _northEast: ne }: Corners = JSON.parse(json);
        const text = [sw.lat, sw.lng, ne.lat, ne.lng].map((edge) => Number(edge.toFixed(DECIMALS))).join();
        return readAreaParam(text) && text;
    } catch {
        return null;
    }
}
