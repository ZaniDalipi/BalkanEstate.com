/**
 * geoDataService.ts
 *
 * The shapes of a city's neighbourhoods, from OpenStreetMap.
 *
 * Flow:
 *   1. MongoDB cache (90 days)
 *   2. Nominatim: the city's boundary (Overpass area) and its centre point
 *   3. Overpass: every named neighbourhood (place=suburb/quarter/neighbourhood…
 *      as points, ways and relations) plus admin subdivisions
 *   4. Neighbourhoods win when the city has enough of them: mapped areas are
 *      drawn as mapped; point-only ones get the ground nearest to them, kept
 *      to the city's built-up land (so nothing spills into the sea)
 *   5. Otherwise, admin subdivisions at a useful granularity
 *   6. Cache with the fetch time, which the UI shows
 */

import { apiLogger } from '../../../infrastructure/logging/logger';
import { createPromiseCache } from '../../../shared/utils/promiseCache';
import CityGeoData, { CityBoundarySource } from '../infrastructure/models/CityGeoData';
import {
  overpassToGeoJSON,
  type GeoJSONFeature,
  type GeoJSONFeatureCollection,
} from '../domain/neighbourhoods/overpassToGeoJSON';
import { overpassToLandPolygons, overpassToPlaces } from '../domain/neighbourhoods/overpassToPlaces';
import { MIN_NEIGHBOURHOODS, selectNeighbourhoodPlaces } from '../domain/neighbourhoods/selectNeighbourhoodPlaces';
import { buildBuiltUpMask } from '../domain/neighbourhoods/builtUpMask';
import { buildNeighbourhoodShapes } from '../domain/neighbourhoods/neighbourhoodShapes';
import { shapesToFeatures } from '../domain/neighbourhoods/shapesToFeatures';
import {
  fetchBuiltUpElements,
  fetchCityLocation,
  fetchNeighbourhoodElements,
} from '../domain/neighbourhoods/fetchCityOsm';

export type { GeoJSONFeatureCollection } from '../domain/neighbourhoods/overpassToGeoJSON';

const GEO_CACHE_DAYS = 90;
/**
 * Bump when the way shapes are built changes, so cached cities are rebuilt.
 * 2: point-only neighbourhoods included, shapes clipped to built-up land.
 */
export const GEO_SCHEMA_VERSION = 2;


const MIN_DISTRICTS = 3;
const MAX_DISTRICTS = 60;

export interface BoundarySelection {
  geojson: GeoJSONFeatureCollection;
  source: CityBoundarySource;
  adminLevel: number;
}

const isPlaceFeature = (f: GeoJSONFeature): boolean =>
  typeof f.properties.place === 'string' && (f.properties.place as string).length > 0;

/**
 * Choose one coherent set of shapes to draw.
 *
 * Only one set can be drawn: mixing administrative districts with mapped
 * neighbourhood areas would overlay two different partitions of the same
 * ground. Administrative subdivisions win when they exist at a useful
 * granularity; otherwise the `place` areas are used, which is what makes
 * neighbourhoods appear in cities where they are not administrative units
 * (Tirana's Blloku, for instance, is a place, not an admin boundary).
 */
export function selectBoundarySet(raw: GeoJSONFeatureCollection): BoundarySelection {
  const empty: BoundarySelection = {
    geojson: { type: 'FeatureCollection', features: [] },
    source: 'admin',
    adminLevel: 8,
  };
  if (raw.features.length === 0) return empty;

  const adminFeatures = raw.features.filter(f => !isPlaceFeature(f));
  const placeFeatures = raw.features.filter(isPlaceFeature);

  const byLevel = new Map<number, GeoJSONFeature[]>();
  for (const f of adminFeatures) {
    const lvl = typeof f.properties.admin_level === 'number' ? f.properties.admin_level : 8;
    if (!byLevel.has(lvl)) byLevel.set(lvl, []);
    byLevel.get(lvl)!.push(f);
  }

  // Coarse levels first: level 9 districts beat level 10 blocks for a city view.
  const levels = [...byLevel.keys()].sort((a, b) => a - b);
  for (const lvl of levels) {
    const features = byLevel.get(lvl)!;
    if (features.length >= MIN_DISTRICTS && features.length <= MAX_DISTRICTS) {
      return { geojson: { type: 'FeatureCollection', features }, source: 'admin', adminLevel: lvl };
    }
  }

  // No usable admin granularity — fall back to mapped neighbourhood areas.
  if (placeFeatures.length >= MIN_DISTRICTS) {
    return {
      geojson: {
        type: 'FeatureCollection',
        features: placeFeatures.slice(0, MAX_DISTRICTS),
      },
      source: 'place',
      adminLevel: 0,
    };
  }

  // Last resort: the most populated admin level, even if it is coarse.
  if (levels.length > 0) {
    let best = levels[0];
    for (const [lvl, features] of byLevel) {
      if (features.length > (byLevel.get(best)?.length ?? 0)) best = lvl;
    }
    return {
      geojson: { type: 'FeatureCollection', features: byLevel.get(best) ?? [] },
      source: 'admin',
      adminLevel: best,
    };
  }

  // Only a handful of place areas: still better than nothing to draw.
  if (placeFeatures.length > 0) {
    return {
      geojson: { type: 'FeatureCollection', features: placeFeatures },
      source: 'place',
      adminLevel: 0,
    };
  }

  return empty;
}

// ── Building ──────────────────────────────────────────────────────────────────

interface BuiltGeoData {
  boundaries: GeoJSONFeatureCollection;
  source: CityBoundarySource;
  adminLevel: number;
  center: { lat: number; lng: number };
}

async function buildCityGeoData(city: string, country: string): Promise<BuiltGeoData | null> {
  const location = await fetchCityLocation(city, country);
  if (!location) {
    apiLogger.warn(`No OSM area found for ${city}, ${country}`);
    return null;
  }
  await new Promise(r => setTimeout(r, 1000)); // be gentle with the public OSM servers

  const elements = await fetchNeighbourhoodElements(location.areaId);
  const places = selectNeighbourhoodPlaces(overpassToPlaces(elements), location.center);

  if (places.length >= MIN_NEIGHBOURHOODS) {
    let mask = null;
    if (places.some(p => p.area == null)) {
      try {
        mask = buildBuiltUpMask(overpassToLandPolygons(await fetchBuiltUpElements(location.areaId)));
      } catch (err) {
        // Without land the shapes are only capped by distance — still usable.
        apiLogger.warn(`Built-up land fetch failed for ${city}, ${country}:`, err);
      }
    }
    const features = shapesToFeatures(buildNeighbourhoodShapes(places, mask));
    if (features.length >= MIN_NEIGHBOURHOODS) {
      return {
        boundaries: { type: 'FeatureCollection', features },
        source: 'place',
        adminLevel: 0,
        center: location.center,
      };
    }
  }

  const selection = selectBoundarySet(overpassToGeoJSON(elements));
  if (selection.geojson.features.length === 0) return null;
  return { boundaries: selection.geojson, source: selection.source, adminLevel: selection.adminLevel, center: location.center };
}

// One OSM build per city at a time: the map and the neighbourhood list ask together.
const inFlight = createPromiseCache<BuiltGeoData | null>(10 * 60 * 1000, 200, 5 * 60 * 1000);

// ── Public API ────────────────────────────────────────────────────────────────

export interface CityGeoDataResult {
  boundaries: GeoJSONFeatureCollection;
  source: CityBoundarySource;
  /** The city's centre point, when known (used to rank neighbourhoods). */
  center: { lat: number; lng: number } | null;
  /** When these shapes were fetched from OpenStreetMap — shown to the reader. */
  fetchedAt: Date;
}

export async function getCityGeoData(
  city: string,
  country: string,
  forceRefresh = false
): Promise<CityGeoDataResult | null> {
  if (!forceRefresh) {
    try {
      const cached = await CityGeoData.findOne({ city, country }).lean();
      if (cached && (cached.schemaVersion ?? 1) >= GEO_SCHEMA_VERSION) {
        const ageMs = Date.now() - cached.lastUpdated.getTime();
        if (ageMs < GEO_CACHE_DAYS * 24 * 60 * 60 * 1000) {
          return {
            boundaries: cached.boundaries as unknown as GeoJSONFeatureCollection,
            source: cached.boundarySource ?? 'admin',
            center: cached.center ?? null,
            // The cached fetch time, not "now" — the reader is being told when
            // the data was pulled, not when they asked for it.
            fetchedAt: cached.lastUpdated,
          };
        }
      }
    } catch (err) {
      apiLogger.warn(`CityGeoData cache lookup failed for ${city}/${country}:`, err);
    }
  }

  try {
    const built = await inFlight.get(`${city}|${country}`, () => buildCityGeoData(city, country));
    if (!built) {
      apiLogger.warn(`No boundaries found for ${city}, ${country}`);
      return null;
    }

    const fetchedAt = new Date();
    await CityGeoData.findOneAndUpdate(
      { city, country },
      {
        boundaries: built.boundaries,
        adminLevel: built.adminLevel,
        boundarySource: built.source,
        featureCount: built.boundaries.features.length,
        center: built.center,
        schemaVersion: GEO_SCHEMA_VERSION,
        lastUpdated: fetchedAt,
      },
      { upsert: true, new: true }
    );

    apiLogger.info(
      `Cached ${built.boundaries.features.length} ${built.source} boundaries for ${city}, ${country}`,
    );
    return { boundaries: built.boundaries, source: built.source, center: built.center, fetchedAt };
  } catch (err) {
    apiLogger.error(`Failed to fetch geo data for ${city}, ${country}:`, err);
    return null;
  }
}
