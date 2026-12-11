import type { GeoJSONFeature } from './overpassToGeoJSON';
import type { NeighbourhoodShape } from './types';

/** Shapes → GeoJSON features with the properties the map and the suburb list read. */
export function shapesToFeatures(shapes: readonly NeighbourhoodShape[]): GeoJSONFeature[] {
  return shapes.map(({ place, geometry, approximate }) => ({
    type: 'Feature',
    id: `${place.osmType}/${place.osmId}`,
    properties: {
      osm_id: place.osmId,
      osm_type: place.osmType,
      name: place.name,
      name_en: place.nameEn,
      place: place.kind,
      admin_level: null,
      approximate,
      center: [place.center.lng, place.center.lat],
      wikipedia: place.wikipedia,
      wikidata: place.wikidata,
      population: place.population ?? null,
    },
    geometry: geometry as GeoJSONFeature['geometry'],
  }));
}
