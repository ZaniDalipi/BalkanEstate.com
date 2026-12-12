/**
 * Count amenities inside each neighbourhood shape.
 * A bounding-box test first keeps this fast for thousands of points.
 */

import { areaContains } from '../planarGeometry';
import type { AreaGeometry, Ring } from '../types';
import { emptyCounts, type AmenityCounts } from './amenityCategories';
import type { AmenityPoint } from './amenityQuery';

interface Bounds { minLat: number; maxLat: number; minLng: number; maxLng: number }

function boundsOf(area: AreaGeometry): Bounds {
  const polygons = area.type === 'Polygon' ? [area.coordinates as Ring[]] : (area.coordinates as Ring[][]);
  const b = { minLat: Infinity, maxLat: -Infinity, minLng: Infinity, maxLng: -Infinity };
  for (const [outer] of polygons) {
    for (const [lng, lat] of outer ?? []) {
      b.minLat = Math.min(b.minLat, lat); b.maxLat = Math.max(b.maxLat, lat);
      b.minLng = Math.min(b.minLng, lng); b.maxLng = Math.max(b.maxLng, lng);
    }
  }
  return b;
}

/** Counts per area, in the areas' order. A point counts for the first area that holds it. */
export function countAmenities(areas: readonly AreaGeometry[], points: readonly AmenityPoint[]): AmenityCounts[] {
  const bounds = areas.map(boundsOf);
  const counts = areas.map(() => emptyCounts());
  for (const p of points) {
    const at = { lat: p.lat, lng: p.lng };
    for (let i = 0; i < areas.length; i++) {
      const b = bounds[i];
      if (p.lat < b.minLat || p.lat > b.maxLat || p.lng < b.minLng || p.lng > b.maxLng) continue;
      if (areaContains(areas[i], at)) { counts[i][p.category]++; break; }
    }
  }
  return counts;
}
