/**
 * The map area of a saved search. Pure.
 *
 * Stored as JSON of its south-west and north-east corners. Until version 2 the
 * quotes were stored as `&quot;`, which the alerts could not read: they took
 * the area for "anywhere".
 */
import { decodeEntities } from './decodeEntities';

export interface SavedArea {
  south: number;
  west: number;
  north: number;
  east: number;
}

export type AreaResult = { ok: true; area: SavedArea | null } | { ok: false };

const within = (value: unknown, most: number): value is number => typeof value === 'number' && Math.abs(value) <= most;

function readCorners(parsed: any): SavedArea | null {
  // An outline, as some of the oldest searches have it: the box around it.
  const ring: unknown = parsed?.coordinates?.[0];
  if (Array.isArray(ring) && ring.length > 2 && ring.every((point) => Array.isArray(point))) {
    const lngs = ring.map((point) => point[0]);
    const lats = ring.map((point) => point[1]);
    return { south: Math.min(...lats), west: Math.min(...lngs), north: Math.max(...lats), east: Math.max(...lngs) };
  }
  const { _southWest: southWest, _northEast: northEast } = parsed ?? {};
  if (!southWest || !northEast) return null;
  return { south: southWest.lat, west: southWest.lng, north: northEast.lat, east: northEast.lng };
}

/** `ok: false` for an area that is there but cannot be used. */
export function readArea(raw: unknown): AreaResult {
  if (raw === null || raw === undefined || raw === '' || raw === 'null') return { ok: true, area: null };
  if (typeof raw !== 'string') return { ok: false };
  try {
    const area = readCorners(JSON.parse(decodeEntities(raw)));
    const isUsable = area !== null && within(area.south, 90) && within(area.north, 90) && within(area.west, 180) && within(area.east, 180)
      && area.south <= area.north && area.west <= area.east;
    return isUsable ? { ok: true, area } : { ok: false };
  } catch {
    return { ok: false };
  }
}

export const writeArea = (area: SavedArea | null): string | null =>
  area && JSON.stringify({ _southWest: { lat: area.south, lng: area.west }, _northEast: { lat: area.north, lng: area.east } });
