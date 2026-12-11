/**
 * Nearest-centre cells: every point of the box goes to the closest site.
 *
 * Each cell starts as the box and is cut by the perpendicular bisector with
 * every other site (Sutherland–Hodgman half-plane clipping). O(n²) is fine
 * for the few dozen neighbourhoods of one city. Longitudes are scaled by
 * cos(latitude) so the bisectors are perpendicular on the ground.
 */

import type { Ring } from './types';

export interface Box {
  minLng: number;
  minLat: number;
  maxLng: number;
  maxLat: number;
}

interface Point { x: number; y: number }

function clipHalfPlane(polygon: Point[], via: Point, normal: Point): Point[] {
  const side = (p: Point) => (p.x - via.x) * normal.x + (p.y - via.y) * normal.y;
  const out: Point[] = [];
  for (let i = 0; i < polygon.length; i++) {
    const current = polygon[i];
    const next = polygon[(i + 1) % polygon.length];
    const dCurrent = side(current);
    const dNext = side(next);
    if (dCurrent <= 0) out.push(current);
    if ((dCurrent <= 0) !== (dNext <= 0)) {
      const denominator = dCurrent - dNext;
      if (Math.abs(denominator) > Number.EPSILON) {
        const t = dCurrent / denominator;
        out.push({ x: current.x + (next.x - current.x) * t, y: current.y + (next.y - current.y) * t });
      }
    }
  }
  return out;
}

/**
 * One closed ring per site, in the sites' order; null for a site that gets no
 * area (a duplicate of an earlier centre).
 */
export function voronoiCells(sites: ReadonlyArray<{ lat: number; lng: number }>, box: Box): Array<Ring | null> {
  const scale = Math.max(0.05, Math.cos((((box.minLat + box.maxLat) / 2) * Math.PI) / 180));
  const planar = sites.map(s => ({ x: s.lng * scale, y: s.lat }));
  const rectangle: Point[] = [
    { x: box.minLng * scale, y: box.minLat },
    { x: box.maxLng * scale, y: box.minLat },
    { x: box.maxLng * scale, y: box.maxLat },
    { x: box.minLng * scale, y: box.maxLat },
  ];

  return planar.map((a, i) => {
    let cell = rectangle;
    for (let j = 0; j < planar.length && cell.length > 0; j++) {
      if (i === j) continue;
      const b = planar[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      if (dx === 0 && dy === 0) {
        if (j < i) return null;
        continue;
      }
      cell = clipHalfPlane(cell, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, { x: dx, y: dy });
    }
    if (cell.length < 3) return null;
    const ring: Ring = cell.map(p => [p.x / scale, p.y]);
    ring.push(ring[0]);
    return ring;
  });
}

/** The sites' bounding box, padded by `padKm` on every side. */
export function paddedBox(points: ReadonlyArray<{ lat: number; lng: number }>, padKm: number): Box {
  let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
  for (const p of points) {
    minLat = Math.min(minLat, p.lat);
    maxLat = Math.max(maxLat, p.lat);
    minLng = Math.min(minLng, p.lng);
    maxLng = Math.max(maxLng, p.lng);
  }
  const latPad = padKm / 111.32;
  const lngPad = padKm / (111.32 * Math.max(0.05, Math.cos((((minLat + maxLat) / 2) * Math.PI) / 180)));
  return { minLat: minLat - latPad, maxLat: maxLat + latPad, minLng: minLng - lngPad, maxLng: maxLng + lngPad };
}
