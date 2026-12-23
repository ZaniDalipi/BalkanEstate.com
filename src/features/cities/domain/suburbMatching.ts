/**
 * Pairing OpenStreetMap shapes with the neighbourhood list: by name (exact
 * first, then loose), else by the neighbourhood centre lying inside the shape.
 */

import type { SuburbEntry } from '@/src/shared/types/suburb.types';

/** The GeoJSON geometry parts this needs, without the geojson package. */
export interface ShapeGeometry {
  type: string;
  coordinates: unknown;
}

/**
 * Lower case, accents and every character outside a-z / 0-9 removed. A name
 * written only in another script (Cyrillic, Greek) becomes '' — see
 * `matchSuburb` for what that leads to.
 */
export function normalizeForMatch(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * The neighbourhood a shape's names stand for. Exact first: with every
 * neighbourhood listed, a loose match would pair "Center" with "Center East".
 * Open item: a name that normalises to '' is contained in every name, so it
 * loosely matches the first neighbourhood.
 */
export function matchSuburb(
  candidates: Array<string | null | undefined>,
  suburbs: SuburbEntry[],
): SuburbEntry | undefined {
  const names = (candidates.filter(Boolean) as string[]).map(normalizeForMatch);
  const suburbNames = (s: SuburbEntry) =>
    [s.name, s.nameLocal].filter(Boolean).map((n) => normalizeForMatch(n as string));
  const exact = suburbs.find((s) => suburbNames(s).some((n) => names.includes(n)));
  if (exact) return exact;
  for (const nc of names) {
    const m = suburbs.find((s) => suburbNames(s).some((ns) => ns.includes(nc) || nc.includes(ns)));
    if (m) return m;
  }
  return undefined;
}

/** Ray casting over a GeoJSON ring of `[lon, lat]` pairs. */
export function pointInRing(lat: number, lng: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const yi = ring[i][1], yj = ring[j][1];
    const xi = ring[i][0], xj = ring[j][0];
    if ((yi > lat) !== (yj > lat) && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export function suburbCenterInGeometry(s: SuburbEntry, geometry: ShapeGeometry): boolean {
  const { lat, lng } = s.center;
  if (geometry.type === 'Polygon') {
    return pointInRing(lat, lng, (geometry.coordinates as number[][][])[0]);
  }
  if (geometry.type === 'MultiPolygon') {
    return (geometry.coordinates as number[][][][]).some((poly) => pointInRing(lat, lng, poly[0]));
  }
  return false;
}

export function matchSuburbByGeography(geometry: ShapeGeometry, suburbs: SuburbEntry[]): SuburbEntry | undefined {
  return suburbs.find((s) => suburbCenterInGeometry(s, geometry));
}

/** The average of the neighbourhood centres; the Balkans' middle when there are none. */
export function suburbsCenter(suburbs: SuburbEntry[]): [number, number] {
  if (!suburbs.length) return [42, 21];
  return [
    suburbs.reduce((s, x) => s + x.center.lat, 0) / suburbs.length,
    suburbs.reduce((s, x) => s + x.center.lng, 0) / suburbs.length,
  ];
}

/** What the map knows about one OSM shape. */
export interface ShapeProps {
  suburbName: string | null;
  osmName: string;
  osmNameEn: string | null;
  pricePerSqm: number | null;
  featureIndex: number;
  /** Outline derived from neighbouring places, not mapped in OSM. */
  approximate: boolean;
}

export interface ShapeInput {
  geometry: ShapeGeometry;
  properties: { name?: unknown; name_en?: unknown; approximate?: unknown };
}

/** Each shape's matched neighbourhood and price: name first, then geography. */
export function describeShape(feature: ShapeInput, index: number, suburbs: SuburbEntry[]): ShapeProps {
  const osmName = (feature.properties.name as string) ?? '';
  const osmNameEn = (feature.properties.name_en as string | null) ?? null;
  const matched =
    matchSuburb([osmNameEn, osmName], suburbs) ??
    matchSuburbByGeography(feature.geometry, suburbs);
  return {
    suburbName: matched?.name ?? null,
    osmName,
    osmNameEn,
    pricePerSqm: matched?.stats.avgPricePerSqm ?? null,
    featureIndex: index,
    approximate: feature.properties.approximate === true,
  };
}

/** The neighbourhoods with every price replaced by the official one. */
export function withOfficialPrice(suburbs: SuburbEntry[], officialAvgPrice: number): SuburbEntry[] {
  return suburbs.map((s) => ({ ...s, stats: { ...s.stats, avgPricePerSqm: officialAvgPrice } }));
}
