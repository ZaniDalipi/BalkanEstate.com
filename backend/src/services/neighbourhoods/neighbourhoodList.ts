/**
 * The neighbourhood list behind the map: one entry per drawn shape, named the
 * way the map labels it, ordered from the city centre outwards.
 */

import { kmBetween, largestOuterRing, ringCentroid } from './planarGeometry';
import type { GeoJSONFeature } from './overpassToGeoJSON';
import type { AreaGeometry, Ring } from './types';

export interface ListedNeighbourhood {
  /** Latin-script name (English where OSM has one) — what the list shows. */
  name: string;
  /** The local name when it differs (e.g. Cyrillic). */
  nameLocal?: string;
  center: { lat: number; lng: number };
  /** The outline drawn for it (largest piece). */
  outline: Ring;
  /** A page tied to this neighbourhood: its Wikipedia article, Wikidata item or OSM object. */
  sourceUrl: string;
  /** True when OSM has only a point and the outline was derived. */
  approximate: boolean;
  distanceKm: number;
}

/** `wikipedia=sq:Lagjja X` → https://sq.wikipedia.org/wiki/Lagjja_X */
export function wikipediaUrl(tag: string): string | null {
  const match = /^([a-z-]{2,12}):(.+)$/.exec(tag.trim());
  if (!match) return null;
  return `https://${match[1]}.wikipedia.org/wiki/${encodeURIComponent(match[2].replace(/ /g, '_'))}`;
}

export function sourceUrlFor(properties: Record<string, unknown>): string {
  const wikipedia = typeof properties.wikipedia === 'string' ? wikipediaUrl(properties.wikipedia) : null;
  if (wikipedia) return wikipedia;
  if (typeof properties.wikidata === 'string' && /^Q\d+$/.test(properties.wikidata)) {
    return `https://www.wikidata.org/wiki/${properties.wikidata}`;
  }
  const type = typeof properties.osm_type === 'string' ? properties.osm_type : 'relation';
  return `https://www.openstreetmap.org/${type}/${String(properties.osm_id ?? '')}`;
}

function isLatin(s: string): boolean {
  return !/[^\u0000-ɏḀ-ỿ]/.test(s);
}

/** The name the list and the map use for a feature: Latin script, local name kept aside. */
export function listingName(properties: Record<string, unknown>): { name: string; nameLocal?: string } {
  const local = String(properties.name ?? '').trim();
  const english = typeof properties.name_en === 'string' && properties.name_en.trim() ? properties.name_en.trim() : null;
  const name = english && !isLatin(local) ? english : local;
  return { name, nameLocal: name !== local ? local : undefined };
}

function featureCenter(feature: GeoJSONFeature): { lat: number; lng: number } {
  const c = feature.properties.center;
  if (Array.isArray(c) && typeof c[0] === 'number' && typeof c[1] === 'number') {
    return { lng: c[0], lat: c[1] };
  }
  return ringCentroid(largestOuterRing(feature.geometry as AreaGeometry));
}

export function neighbourhoodsFromFeatures(
  features: readonly GeoJSONFeature[],
  cityCentre: { lat: number; lng: number } | null,
): ListedNeighbourhood[] {
  const listed = features.map(feature => {
    const p = feature.properties;
    const { name, nameLocal } = listingName(p);
    const center = featureCenter(feature);
    return {
      name,
      nameLocal,
      center,
      outline: largestOuterRing(feature.geometry as AreaGeometry),
      sourceUrl: sourceUrlFor(p),
      approximate: p.approximate === true,
      distanceKm: 0,
    };
  }).filter(n => n.name.length > 0);

  const centre = cityCentre ?? (listed.length > 0
    ? {
      lat: listed.reduce((s, n) => s + n.center.lat, 0) / listed.length,
      lng: listed.reduce((s, n) => s + n.center.lng, 0) / listed.length,
    }
    : null);
  if (centre) listed.forEach(n => { n.distanceKm = kmBetween(n.center, centre); });

  return listed.sort((a, b) => a.distanceKm - b.distanceKm);
}
