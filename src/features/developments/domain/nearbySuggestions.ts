import type { NearbyKind, NearbyPlace } from './types';

/**
 * Suggestions for "What's nearby" from the map's places: the closest one of
 * each kind, with a travel time ESTIMATED from the straight-line distance.
 * The developer reviews them before anything is saved, because a real route
 * can be longer (a river, a motorway) than the estimate assumes.
 */

/** What this needs of a map place (the map feature's `Poi` fits). */
export interface NearbyPoi {
  name: string;
  /** The map's place category, e.g. `transport`, `education`. */
  category: string;
  lat: number;
  lng: number;
}

/** A view box in degrees (the map feature's `ViewBounds` fits). */
export interface AreaBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

/** The map's place categories that make a useful "nearby" line. */
const KIND_OF: Partial<Record<string, NearbyKind>> = {
  transport: 'transit',
  education: 'school',
  health: 'hospital',
  shopping: 'shopping',
  park: 'park',
  dining: 'restaurant',
  sport: 'gym',
};

/** Streets are not straight lines: a typical city detour. */
const DETOUR = 1.3;
const WALK_KMH = 4.8;
const CITY_DRIVE_KMH = 25;
/** Beyond this on foot, buyers think in driving minutes. */
const MAX_WALK_MINUTES = 25;
/** How far around the residence to look (≈1.5 km). */
const SEARCH_DEG = 0.0135;

/** Great-circle distance in km. */
export const distanceKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }): number => {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
};

/** Walking minutes when it is a walk, else driving minutes. Always at least 1. */
export const travelEstimate = (km: number): Pick<NearbyPlace, 'minutes' | 'mode'> => {
  const road = km * DETOUR;
  const walk = Math.max(1, Math.ceil((road / WALK_KMH) * 60));
  if (walk <= MAX_WALK_MINUTES) return { minutes: walk, mode: 'walk' };
  return { minutes: Math.max(1, Math.ceil((road / CITY_DRIVE_KMH) * 60)), mode: 'drive' };
};

/** The area to load places for around a residence. */
export const searchBounds = (lat: number, lng: number): AreaBounds => {
  const dLng = SEARCH_DEG / Math.max(0.2, Math.cos((lat * Math.PI) / 180));
  return { north: lat + SEARCH_DEG, south: lat - SEARCH_DEG, east: lng + dLng, west: lng - dLng };
};

/**
 * The nearest place of each kind the residence does not list yet, quickest
 * first, at most `max`.
 */
export const suggestNearby = <P extends NearbyPoi>(pois: P[], origin: { lat: number; lng: number }, listed: NearbyKind[], max = 8): NearbyPlace[] => {
  const best = new Map<NearbyKind, { poi: P; km: number }>();
  for (const poi of pois) {
    const kind = KIND_OF[poi.category];
    if (!kind || listed.includes(kind)) continue;
    const km = distanceKm(origin, poi);
    const current = best.get(kind);
    if (!current || km < current.km) best.set(kind, { poi, km });
  }
  return [...best.entries()]
    .map(([kind, { poi, km }]) => ({ kind, name: poi.name.trim().slice(0, 60) || undefined, ...travelEstimate(km) }))
    .sort((a, b) => a.minutes - b.minutes)
    .slice(0, max);
};
