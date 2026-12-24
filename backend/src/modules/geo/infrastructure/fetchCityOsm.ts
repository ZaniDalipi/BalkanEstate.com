/**
 * OpenStreetMap requests for one city: where it is (Nominatim), its
 * neighbourhoods and districts, and its built-up land (Overpass).
 */

import axios from 'axios';
import { NEIGHBOURHOOD_PLACE_KINDS } from '../domain/neighbourhoods/placeTiers';
import type { OverpassElement } from '../domain/neighbourhoods/overpassToGeoJSON';

const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org';

const HTTP_HEADERS = {
  'User-Agent': 'BalkanEstate Research Bot/1.0 (real estate)',
  'Accept-Language': 'en',
};

export interface CityLocation {
  /** Overpass area id for the city's boundary. */
  areaId: number;
  /** The city's own point (its centre as OSM places it). */
  center: { lat: number; lng: number };
}

interface NominatimResult {
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
}

export async function fetchCityLocation(city: string, country: string): Promise<CityLocation | null> {
  const res = await axios.get(`${NOMINATIM_URL}/search`, {
    params: { q: `${city}, ${country}`, format: 'json', limit: 3, featuretype: 'city' },
    headers: HTTP_HEADERS,
    timeout: 12000,
  });
  const results = res.data as NominatimResult[];
  const best = results.find(r => r.osm_type === 'relation') ?? results[0];
  if (!best) return null;
  const areaId = best.osm_type === 'relation'
    ? best.osm_id + 3600000000
    : best.osm_type === 'way' ? best.osm_id + 2400000000 : null;
  if (areaId === null) return null;
  return { areaId, center: { lat: parseFloat(best.lat), lng: parseFloat(best.lon) } };
}

export async function runOverpass(query: string, timeoutMs: number): Promise<OverpassElement[]> {
  const res = await axios.post(OVERPASS_URL, `data=${encodeURIComponent(query)}`, {
    timeout: timeoutMs,
    headers: { ...HTTP_HEADERS, 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  return (res.data?.elements ?? []) as OverpassElement[];
}

/**
 * Neighbourhoods as points, ways and relations, plus administrative
 * subdivisions (used only when the city has too few named neighbourhoods).
 */
export function fetchNeighbourhoodElements(areaId: number): Promise<OverpassElement[]> {
  const kinds = NEIGHBOURHOOD_PLACE_KINDS.join('|');
  const query = `[out:json][timeout:60];area(${areaId})->.city;(`
    + `node(area.city)["place"~"^(${kinds})$"];`
    + `way(area.city)["place"~"^(${kinds})$"];`
    + `relation(area.city)["place"~"^(${kinds})$"];`
    + `relation(area.city)["boundary"="administrative"]["admin_level"~"^(7|8|9|10)$"];`
    + `);out body geom;`;
  return runOverpass(query, 70000);
}

/** Residential, commercial and retail land: where neighbourhoods actually are. */
export function fetchBuiltUpElements(areaId: number): Promise<OverpassElement[]> {
  const query = `[out:json][timeout:90];area(${areaId})->.city;(`
    + `way(area.city)["landuse"~"^(residential|commercial|retail)$"];`
    + `relation(area.city)["landuse"~"^(residential|commercial|retail)$"];`
    + `);out body geom;`;
  return runOverpass(query, 100000);
}
