/**
 * The city's built-up land, from OSM landuse areas (residential, commercial…).
 *
 * Neighbourhoods that OSM knows only as a point get their outline from their
 * neighbours; this mask keeps that outline on land people actually live on,
 * so it stops at the coast, the river and the open fields.
 */

import polygonClipping from 'polygon-clipping';
import type { Geom, MultiPolygon as PcMultiPolygon } from 'polygon-clipping';
import { ringArea, simplifyRing } from './planarGeometry';
import type { MultiPolygonCoords, PolygonCoords } from './types';

/** ~8 m: invisible at city zoom, and keeps thousands of blocks cheap to merge. */
const SIMPLIFY_TOLERANCE_DEG = 0.00008;
/** ~1,000 m²: a single plot says nothing about where a neighbourhood ends. */
const MIN_AREA_DEG2 = 1e-7;
const UNION_BATCH = 250;

function unionAll(geoms: Geom[]): PcMultiPolygon {
  if (geoms.length === 0) return [];
  let layer: Geom[] = geoms;
  while (layer.length > 1) {
    const next: Geom[] = [];
    for (let i = 0; i < layer.length; i += UNION_BATCH) {
      const batch = layer.slice(i, i + UNION_BATCH);
      next.push(polygonClipping.union(batch[0], ...batch.slice(1)));
    }
    layer = next;
  }
  return polygonClipping.union(layer[0]);
}

/** Merge landuse polygons into one mask; null when there is nothing usable. */
export function buildBuiltUpMask(polygons: readonly PolygonCoords[]): MultiPolygonCoords | null {
  const cleaned: Geom[] = [];
  for (const [outer] of polygons) {
    if (!outer || outer.length < 4) continue;
    const ring = simplifyRing(outer, SIMPLIFY_TOLERANCE_DEG);
    if (Math.abs(ringArea(ring)) < MIN_AREA_DEG2) continue;
    cleaned.push([ring]);
  }
  if (cleaned.length === 0) return null;
  try {
    const merged = unionAll(cleaned) as MultiPolygonCoords;
    return merged.length > 0 ? merged : null;
  } catch {
    // Self-intersecting OSM data can trip the sweep line; draw without a mask.
    return null;
  }
}
