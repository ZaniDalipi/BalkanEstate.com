/**
 * Shared types for building a city's neighbourhood map from OpenStreetMap.
 *
 * Coordinates follow GeoJSON order: [lng, lat].
 */

export type Position = [number, number];
export type Ring = Position[];
export type PolygonCoords = Ring[];
export type MultiPolygonCoords = PolygonCoords[];

export interface AreaGeometry {
  type: 'Polygon' | 'MultiPolygon';
  coordinates: PolygonCoords | MultiPolygonCoords;
}

/** How coarse an OSM `place` value is: 0 = largest unit (suburb), 2 = smallest. */
export type PlaceTier = 0 | 1 | 2;

/** One neighbourhood as OpenStreetMap knows it: a point, and its area when mapped. */
export interface NeighbourhoodPlace {
  osmType: 'node' | 'way' | 'relation';
  osmId: number;
  name: string;
  nameEn: string | null;
  /** The OSM `place` value: suburb, quarter, neighbourhood, … */
  kind: string;
  tier: PlaceTier;
  center: { lat: number; lng: number };
  /** The mapped outline, when OSM has one; null for a point-only place. */
  area: AreaGeometry | null;
  /** `wikipedia` / `wikidata` tags: pages OSM itself ties to this place. */
  wikipedia: string | null;
  wikidata: string | null;
  /** OSM `population` tag, when mapped. */
  population?: number | null;
}

/** A neighbourhood ready to draw: its shape and whether that shape is mapped or derived. */
export interface NeighbourhoodShape {
  place: NeighbourhoodPlace;
  geometry: AreaGeometry;
  /** True when OSM has only a point and the outline was derived from neighbours and land. */
  approximate: boolean;
}
