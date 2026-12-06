/**
 * Map areas as plain data.
 *
 * The search state stores an area (the map view, a drawn shape) as JSON, in
 * the shape Leaflet's bounds serialise to: `{ _southWest, _northEast }`. Saved
 * searches hold the same string, so the format is fixed. Everything here is
 * leaflet-free: a `BoundsBox` is the parsed corners, and the narrowing code
 * asks only for `AreaBounds` (contains / centre), which Leaflet's
 * `LatLngBounds` already is, so the map's own bounds can be passed as they are.
 */

export interface LatLngLiteral {
    lat: number;
    lng: number;
}

/** An area's corners, as Leaflet's bounds give them. */
export interface CornerBounds {
    getSouthWest(): LatLngLiteral;
    getNorthEast(): LatLngLiteral;
}

/** What narrowing a list to an area needs. Leaflet's `LatLngBounds` is one. */
export interface AreaBounds {
    contains(point: [number, number]): boolean;
    getCenter(): LatLngLiteral;
}

/** Parsed corners, south-west and north-east. */
export interface BoundsBox {
    sw: LatLngLiteral;
    ne: LatLngLiteral;
}

/** Where the map should fly: a centre and a zoom. */
export interface FlyTarget {
    center: [number, number];
    zoom: number;
}

const toJSON = (sw: LatLngLiteral, ne: LatLngLiteral): string =>
    JSON.stringify({
        _southWest: { lat: sw.lat, lng: sw.lng },
        _northEast: { lat: ne.lat, lng: ne.lng },
    });

/** An area as stored in the search state and in saved searches. */
export const serializeBounds = (bounds: CornerBounds): string =>
    toJSON(bounds.getSouthWest(), bounds.getNorthEast());

export const serializeBox = (box: BoundsBox): string => toJSON(box.sw, box.ne);

/**
 * The box spanning two opposite corners, whichever way round they come: the
 * south-west corner is the smaller latitude and longitude, as Leaflet makes it.
 */
export const boxFromCorners = (a: [number, number], b: [number, number]): BoundsBox => ({
    sw: { lat: Math.min(a[0], b[0]), lng: Math.min(a[1], b[1]) },
    ne: { lat: Math.max(a[0], b[0]), lng: Math.max(a[1], b[1]) },
});

const isLatLng = (v: unknown): v is LatLngLiteral =>
    typeof v === 'object' && v !== null &&
    typeof (v as LatLngLiteral).lat === 'number' && typeof (v as LatLngLiteral).lng === 'number';

/** A stored area, or null when there is none or it is not one. */
export const parseBoundsJSON = (json: string | null): BoundsBox | null => {
    if (!json) return null;
    try {
        const parsed: unknown = JSON.parse(json);
        if (typeof parsed !== 'object' || parsed === null) return null;
        const { _southWest: sw, _northEast: ne } = parsed as Record<string, unknown>;
        if (!isLatLng(sw) || !isLatLng(ne)) return null;
        return boxFromCorners([sw.lat, sw.lng], [ne.lat, ne.lng]);
    } catch {
        return null;
    }
};

export const boxCentre = (box: BoundsBox): LatLngLiteral => ({
    lat: (box.sw.lat + box.ne.lat) / 2,
    lng: (box.sw.lng + box.ne.lng) / 2,
});
