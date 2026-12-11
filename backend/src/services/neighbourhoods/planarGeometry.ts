/**
 * Small planar helpers on [lng, lat] coordinates. Longitudes are scaled by
 * cos(latitude) where distances matter, so a kilometre is a kilometre both ways.
 */

import type { AreaGeometry, Position, Ring } from './types';

const KM_PER_DEG_LAT = 111.32;

export function kmBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const scale = Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  const dx = (a.lng - b.lng) * scale * KM_PER_DEG_LAT;
  const dy = (a.lat - b.lat) * KM_PER_DEG_LAT;
  return Math.hypot(dx, dy);
}

/** A closed ring approximating a circle of `radiusKm` around `center`. */
export function circleRing(center: { lat: number; lng: number }, radiusKm: number, points = 32): Ring {
  const ring: Ring = [];
  const lngKm = KM_PER_DEG_LAT * Math.max(0.05, Math.cos((center.lat * Math.PI) / 180));
  for (let i = 0; i < points; i++) {
    const angle = (i / points) * 2 * Math.PI;
    ring.push([
      center.lng + (radiusKm / lngKm) * Math.sin(angle),
      center.lat + (radiusKm / KM_PER_DEG_LAT) * Math.cos(angle),
    ]);
  }
  ring.push(ring[0]);
  return ring;
}

/** Signed area of a ring in square degrees (positive = counter-clockwise). */
export function ringArea(ring: Ring): number {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    sum += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]);
  }
  return sum / 2;
}

/** Area-weighted centroid of a ring; falls back to the vertex mean for slivers. */
export function ringCentroid(ring: Ring): { lat: number; lng: number } {
  let a = 0, cx = 0, cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const cross = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    a += cross;
    cx += (ring[j][0] + ring[i][0]) * cross;
    cy += (ring[j][1] + ring[i][1]) * cross;
  }
  if (Math.abs(a) < 1e-12) {
    const n = ring.length || 1;
    return {
      lng: ring.reduce((s, p) => s + p[0], 0) / n,
      lat: ring.reduce((s, p) => s + p[1], 0) / n,
    };
  }
  return { lng: cx / (3 * a), lat: cy / (3 * a) };
}

export function pointInRing(point: { lat: number; lng: number }, ring: Ring): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > point.lat) !== (yj > point.lat)
      && point.lng < ((xj - xi) * (point.lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

/** Is the point inside the area (outer ring in, no hole contains it)? */
export function areaContains(area: AreaGeometry, point: { lat: number; lng: number }): boolean {
  const polygons = area.type === 'Polygon'
    ? [area.coordinates as Ring[]]
    : (area.coordinates as Ring[][]);
  return polygons.some(([outer, ...holes]) =>
    outer !== undefined && pointInRing(point, outer) && !holes.some(h => pointInRing(point, h)));
}

/** The largest outer ring of an area — where its label and centre belong. */
export function largestOuterRing(area: AreaGeometry): Ring {
  const polygons = area.type === 'Polygon'
    ? [area.coordinates as Ring[]]
    : (area.coordinates as Ring[][]);
  let best: Ring = polygons[0]?.[0] ?? [];
  for (const [outer] of polygons) {
    if (outer && Math.abs(ringArea(outer)) > Math.abs(ringArea(best))) best = outer;
  }
  return best;
}

/** Douglas–Peucker simplification; keeps the ring closed. */
export function simplifyRing(ring: Ring, tolerance: number): Ring {
  if (ring.length <= 5) return ring;
  const keep = new Uint8Array(ring.length);
  keep[0] = 1;
  keep[ring.length - 1] = 1;
  const stack: Array<[number, number]> = [[0, ring.length - 1]];
  while (stack.length > 0) {
    const [start, end] = stack.pop()!;
    let maxDist = 0, index = -1;
    for (let i = start + 1; i < end; i++) {
      const d = segmentDistance(ring[i], ring[start], ring[end]);
      if (d > maxDist) { maxDist = d; index = i; }
    }
    if (index !== -1 && maxDist > tolerance) {
      keep[index] = 1;
      stack.push([start, index], [index, end]);
    }
  }
  const out = ring.filter((_, i) => keep[i] === 1);
  return out.length >= 4 ? out : ring;
}

function segmentDistance(p: Position, a: Position, b: Position): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lengthSq = dx * dx + dy * dy;
  if (lengthSq === 0) return Math.hypot(p[0] - a[0], p[1] - a[1]);
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / lengthSq));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** Area in km², holes subtracted (equirectangular; fine at city scale). */
export function areaKm2(area: AreaGeometry): number {
  const polygons = area.type === 'Polygon' ? [area.coordinates as Ring[]] : (area.coordinates as Ring[][]);
  let total = 0;
  for (const [outer, ...holes] of polygons) {
    if (!outer || outer.length === 0) continue;
    const scale = Math.cos((outer[0][1] * Math.PI) / 180) * KM_PER_DEG_LAT * KM_PER_DEG_LAT;
    total += (Math.abs(ringArea(outer)) - holes.reduce((s, h) => s + Math.abs(ringArea(h)), 0)) * scale;
  }
  return Math.max(0, total);
}
