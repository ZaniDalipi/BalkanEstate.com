/** The rectangle drawn on the map for a saved search (Leaflet's bounds JSON). */
export interface SearchArea {
  _southWest: { lat: number; lng: number };
  _northEast: { lat: number; lng: number };
}

const isPoint = (p: unknown): p is { lat: number; lng: number } =>
  !!p && typeof p === 'object' &&
  typeof (p as { lat?: unknown }).lat === 'number' && typeof (p as { lng?: unknown }).lng === 'number';

/**
 * The saved area, or null when there is none or it cannot be read. The server
 * may send the JSON with HTML-encoded quotes; `decode` turns them back.
 */
export function parseSearchArea(raw: unknown, decode: (text: string) => string): SearchArea | null {
  try {
    if (!raw) return null;
    let parsed: unknown = raw;
    if (typeof parsed === 'string') {
      let text = parsed.trim();
      if (!text || text === 'null' || text === 'undefined') return null;
      if (text.includes('&quot;') || text.includes('&#')) text = decode(text);
      parsed = JSON.parse(text);
    }
    if (!parsed || typeof parsed !== 'object') return null;
    const { _southWest, _northEast } = parsed as Partial<SearchArea>;
    if (!isPoint(_southWest) || !isPoint(_northEast)) return null;
    return parsed as SearchArea;
  } catch {
    return null;
  }
}

const span = (area: SearchArea) => ({
  south: Math.min(area._southWest.lat, area._northEast.lat),
  north: Math.max(area._southWest.lat, area._northEast.lat),
  west: Math.min(area._southWest.lng, area._northEast.lng),
  east: Math.max(area._southWest.lng, area._northEast.lng),
});

/** Whether the point lies in the area (edges included). */
export function isInArea(area: SearchArea, lat: number, lng: number): boolean {
  const { south, north, west, east } = span(area);
  return lat >= south && lat <= north && lng >= west && lng <= east;
}

/** Where the map flies to show the whole area with some room around it. */
export function areaView(area: SearchArea): { center: [number, number]; zoom: number } {
  const { south, north, west, east } = span(area);
  const maxDiff = Math.max(north - south, east - west);
  let zoom = 14;
  if (maxDiff > 2) zoom = 7;
  else if (maxDiff > 1) zoom = 8;
  else if (maxDiff > 0.5) zoom = 9;
  else if (maxDiff > 0.2) zoom = 10;
  else if (maxDiff > 0.1) zoom = 11;
  else if (maxDiff > 0.05) zoom = 12;
  else if (maxDiff > 0.02) zoom = 13;
  // One level out, for room around the area.
  return { center: [(south + north) / 2, (west + east) / 2], zoom: Math.max(5, zoom - 1) };
}
