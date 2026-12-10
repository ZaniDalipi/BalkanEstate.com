/**
 * Read neighbourhoods and built-up land out of an Overpass response.
 */

import { largestOuterRing, ringCentroid } from './planarGeometry';
import { placeTier } from './placeTiers';
import { relationToFeature, wayToFeature } from './overpassToGeoJSON';
import type { GeoJSONFeature, OverpassElement } from './overpassToGeoJSON';
import type { AreaGeometry, NeighbourhoodPlace, PolygonCoords } from './types';

function pickName(tags: Record<string, string>): { name: string; nameEn: string | null } | null {
  const name = (tags.name ?? tags['name:en'] ?? tags['name:latin'])?.trim();
  if (!name) return null;
  return { name, nameEn: tags['name:en'] ?? tags['name:latin'] ?? null };
}

function featureArea(feature: GeoJSONFeature): AreaGeometry {
  return feature.geometry as AreaGeometry;
}

/** Every named neighbourhood-scale `place`, as a point or as an area. */
export function overpassToPlaces(elements: readonly OverpassElement[]): NeighbourhoodPlace[] {
  const places: NeighbourhoodPlace[] = [];

  for (const el of elements) {
    const tags = el.tags ?? {};
    const tier = placeTier(tags.place);
    if (tier === null) continue;
    const names = pickName(tags);
    if (!names) continue;

    const common = {
      osmType: el.type,
      osmId: el.id,
      ...names,
      kind: tags.place,
      tier,
      wikipedia: tags.wikipedia ?? null,
      wikidata: tags.wikidata ?? null,
    };

    if (el.type === 'node') {
      places.push({ ...common, center: { lat: el.lat, lng: el.lon }, area: null });
      continue;
    }

    const feature = el.type === 'relation' ? relationToFeature(el) : wayToFeature(el);
    if (!feature) continue;
    const area = featureArea(feature);
    // The area's own label node (if the relation has one) is not fetched; the
    // centroid of its largest piece is where a reader looks for the label.
    places.push({ ...common, center: ringCentroid(largestOuterRing(area)), area });
  }

  return places;
}

/** Outer rings of landuse areas, for the built-up mask. */
export function overpassToLandPolygons(elements: readonly OverpassElement[]): PolygonCoords[] {
  const polygons: PolygonCoords[] = [];
  for (const el of elements) {
    if (el.type === 'node') continue;
    // Landuse areas are rarely named; the converters skip unnamed shapes.
    const tags = { name: 'land', ...(el.tags ?? {}) };
    const feature = el.type === 'relation'
      ? relationToFeature({ ...el, tags })
      : wayToFeature({ ...el, tags });
    if (!feature) continue;
    const geometry = feature.geometry;
    if (geometry.type === 'Polygon') polygons.push(geometry.coordinates);
    else polygons.push(...geometry.coordinates);
  }
  return polygons;
}
