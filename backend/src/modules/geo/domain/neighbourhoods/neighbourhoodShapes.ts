/**
 * Give every neighbourhood a shape.
 *
 *  - Mapped in OSM as an area → that outline, exactly.
 *  - Mapped only as a point → the ground nearer to it than to any other
 *    neighbourhood, kept to built-up land, outside every mapped area, and
 *    within a few km of its point. Flagged `approximate` for the map legend.
 */

import polygonClipping from 'polygon-clipping';
import type { Geom, MultiPolygon as PcMultiPolygon } from 'polygon-clipping';
import { circleRing, kmBetween, ringArea } from './planarGeometry';
import { paddedBox, voronoiCells } from './voronoiCells';
import type {
  AreaGeometry, MultiPolygonCoords, NeighbourhoodPlace, NeighbourhoodShape, PolygonCoords, Ring,
} from './types';

const MIN_REACH_KM = 0.6;
const MAX_REACH_KM = 3.5;
/** A point-only place with no built-up land around it still gets a small patch. */
const FALLBACK_REACH_KM = 0.4;
/** Fragments under this share of the largest piece are noise from the mask. */
const MIN_FRAGMENT_SHARE = 0.03;

function asGeom(area: AreaGeometry): Geom {
  return area.coordinates as Geom;
}

function nearestNeighbourKm(index: number, places: readonly NeighbourhoodPlace[]): number {
  let best = Infinity;
  places.forEach((other, j) => {
    if (j !== index) best = Math.min(best, kmBetween(places[index].center, other.center));
  });
  return Number.isFinite(best) ? best : MAX_REACH_KM;
}

function roundRing(ring: Ring): Ring {
  return ring.map(([lng, lat]) => [Math.round(lng * 1e6) / 1e6, Math.round(lat * 1e6) / 1e6]);
}

/** Drop slivers, round coordinates, and say Polygon when there is one piece. */
function tidy(multi: PcMultiPolygon): AreaGeometry | null {
  const pieces = (multi as MultiPolygonCoords).filter(p => p[0] && p[0].length >= 4);
  if (pieces.length === 0) return null;
  const largest = Math.max(...pieces.map(p => Math.abs(ringArea(p[0]))));
  const kept = pieces
    .filter(p => Math.abs(ringArea(p[0])) >= largest * MIN_FRAGMENT_SHARE)
    .map(p => p.map(roundRing) as PolygonCoords);
  if (kept.length === 1) return { type: 'Polygon', coordinates: kept[0] };
  return { type: 'MultiPolygon', coordinates: kept };
}

function derivedShape(
  cell: Ring,
  place: NeighbourhoodPlace,
  reachKm: number,
  mask: MultiPolygonCoords | null,
  mapped: PcMultiPolygon,
): AreaGeometry | null {
  const reach: Geom = [circleRing(place.center, reachKm)];
  let shape = polygonClipping.intersection([cell], reach);
  if (mask) shape = polygonClipping.intersection(shape, mask as Geom);
  if (mapped.length > 0) shape = polygonClipping.difference(shape, mapped);
  const result = tidy(shape);
  if (result) return result;

  // Nothing built-up around the point: a small patch, still outside mapped areas.
  let patch = polygonClipping.intersection([cell], [circleRing(place.center, FALLBACK_REACH_KM)]);
  if (mapped.length > 0) patch = polygonClipping.difference(patch, mapped);
  return tidy(patch);
}

export function buildNeighbourhoodShapes(
  places: readonly NeighbourhoodPlace[],
  mask: MultiPolygonCoords | null,
): NeighbourhoodShape[] {
  if (places.length === 0) return [];

  const mappedAreas = places.filter(p => p.area != null).map(p => asGeom(p.area!));
  let mapped: PcMultiPolygon = [];
  try {
    if (mappedAreas.length > 0) mapped = polygonClipping.union(mappedAreas[0], ...mappedAreas.slice(1));
  } catch {
    mapped = [];
  }

  const cells = voronoiCells(places.map(p => p.center), paddedBox(places.map(p => p.center), MAX_REACH_KM));
  const shapes: NeighbourhoodShape[] = [];

  places.forEach((place, i) => {
    if (place.area) {
      shapes.push({ place, geometry: place.area, approximate: false });
      return;
    }
    const cell = cells[i];
    if (!cell) return;
    const reachKm = Math.min(MAX_REACH_KM, Math.max(MIN_REACH_KM, nearestNeighbourKm(i, places) * 1.6));
    try {
      const geometry = derivedShape(cell, place, reachKm, mask, mapped);
      if (geometry) shapes.push({ place, geometry, approximate: true });
    } catch {
      // Degenerate geometry from OSM: skip this one shape rather than the map.
    }
  });

  return shapes;
}
