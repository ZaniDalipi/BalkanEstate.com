/**
 * Pure rules for "an open house or auction near you": where the visitor is
 * (untrusted query input) and which listings count as near and soon.
 */
import type { RuleResult } from '../openHouse/openHouseRules';

/** How far from the visitor a home may be to be suggested. */
export const NEARBY_DEFAULT_RADIUS_KM = 40;
export const NEARBY_MAX_RADIUS_KM = 50;
/** Only events this soon are worth interrupting someone for. */
export const NEARBY_WINDOW_DAYS = 30;
export const NEARBY_MAX_RESULTS = 3;

export interface NearbyQuery {
  lat: number;
  lng: number;
  radiusKm: number;
}

const num = (raw: unknown): number | null => {
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
};

/** Query string → where to look, or exactly what is wrong. */
export function parseNearbyQuery(q: Record<string, unknown>): RuleResult<NearbyQuery> {
  const lat = num(q.lat);
  const lng = num(q.lng);
  if (lat === null || lng === null) return { ok: false, error: 'lat and lng are required numbers' };
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return { ok: false, error: 'lat must be -90..90 and lng -180..180' };
  let radiusKm = NEARBY_DEFAULT_RADIUS_KM;
  if (q.radiusKm != null && q.radiusKm !== '') {
    const r = num(q.radiusKm);
    if (r === null || r <= 0 || r > NEARBY_MAX_RADIUS_KM) return { ok: false, error: `radiusKm must be above 0 and at most ${NEARBY_MAX_RADIUS_KM}` };
    radiusKm = r;
  }
  return { ok: true, value: { lat, lng, radiusKm } };
}

export interface Located {
  lat?: number;
  lng?: number;
}

/**
 * The listings within `radiusKm`, nearest first, each with its distance
 * rounded to 0.1 km; rows without a usable location are left out.
 */
export function nearestWithin<T extends Located>(
  rows: T[],
  from: { lat: number; lng: number },
  radiusKm: number,
  distanceMeters: (aLat: number, aLng: number, bLat: number, bLng: number) => number,
  limit = NEARBY_MAX_RESULTS,
): Array<T & { distanceKm: number }> {
  return rows
    .filter((r) => Number.isFinite(r.lat) && Number.isFinite(r.lng) && !(r.lat === 0 && r.lng === 0))
    .map((r) => ({ ...r, distanceKm: Math.round(distanceMeters(from.lat, from.lng, r.lat as number, r.lng as number) / 100) / 10 }))
    .filter((r) => r.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}
