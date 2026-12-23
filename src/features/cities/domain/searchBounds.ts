/**
 * The drawn-area JSON the search page reads (`{_southWest, _northEast}`),
 * built from a geocoder bounding box or a neighbourhood polygon.
 */

/** Nominatim's `[south, north, west, east]`; null when there is none. */
export function boundsFromBoundingBox(boundingbox: readonly (string | number)[] | undefined): string | null {
  if (!boundingbox) return null;
  const [south, north, west, east] = boundingbox.map(Number);
  return JSON.stringify({
    _southWest: { lat: south, lng: west },
    _northEast: { lat: north, lng: east },
  });
}

/** A GeoJSON ring of `[lon, lat]` pairs; null when it is empty. */
export function boundsFromRing(ring: readonly number[][]): string | null {
  if (ring.length === 0) return null;
  const lats = ring.map((c) => c[1]);
  const lngs = ring.map((c) => c[0]);
  return JSON.stringify({
    _southWest: { lat: Math.min(...lats), lng: Math.min(...lngs) },
    _northEast: { lat: Math.max(...lats), lng: Math.max(...lngs) },
  });
}
