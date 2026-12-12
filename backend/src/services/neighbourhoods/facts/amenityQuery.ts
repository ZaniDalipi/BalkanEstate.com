/**
 * One Overpass request for every amenity category in a box.
 *
 * Each category's results are preceded by a `make` marker carrying its key,
 * so the response can be split without downloading the elements' tags —
 * only ids and centres (`out ids center qt`), which keeps big cities small.
 */

import { AMENITY_CATEGORIES, type AmenityCategory } from './amenityCategories';

export interface Bbox { south: number; west: number; north: number; east: number }

export interface AmenityPoint { category: AmenityCategory; lat: number; lng: number }

export function buildAmenityQuery(box: Bbox): string {
  const b = `${box.south},${box.west},${box.north},${box.east}`;
  const sets = AMENITY_CATEGORIES.map(({ key, filters }) => {
    const statements = filters.map(f => `nwr${f}(${b});`).join('');
    return `make cat name="${key}";out;(${statements});out ids center qt;`;
  });
  return `[out:json][timeout:90];${sets.join('')}`;
}

interface RawElement {
  type: string;
  tags?: Record<string, string>;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
}

const CATEGORY_KEYS = new Set<string>(AMENITY_CATEGORIES.map(c => c.key));

/** Split the response at its markers into categorised points. */
export function parseAmenityResponse(elements: readonly unknown[]): AmenityPoint[] {
  const points: AmenityPoint[] = [];
  let category: AmenityCategory | null = null;
  for (const raw of elements) {
    if (!raw || typeof raw !== 'object') continue;
    const el = raw as RawElement;
    if (el.type === 'cat') {
      const name = el.tags?.name ?? '';
      category = CATEGORY_KEYS.has(name) ? (name as AmenityCategory) : null;
      continue;
    }
    if (!category) continue;
    const lat = el.lat ?? el.center?.lat;
    const lng = el.lon ?? el.center?.lon;
    if (typeof lat === 'number' && typeof lng === 'number') points.push({ category, lat, lng });
  }
  return points;
}
