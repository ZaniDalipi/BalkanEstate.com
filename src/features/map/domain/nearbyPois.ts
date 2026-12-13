/**
 * Named places near a property for the 3D view, from OpenStreetMap (Overpass).
 * Pure: the query text, the category rule, de-duplication and distance.
 */
import type { SoftIconName } from '@/src/shared/illustrations/types';

export interface NearbyPoiCategory {
  icon: SoftIconName;
  color: string;
  label: string;
}

/** POI category styling. */
export const NEARBY_POI_CATEGORIES: Record<string, NearbyPoiCategory> = {
  university: { icon: 'gradCap', color: '#7c3aed', label: 'University' },
  school: { icon: 'gradCap', color: '#2563eb', label: 'School' },
  hospital: { icon: 'plus', color: '#dc2626', label: 'Hospital' },
  clinic: { icon: 'plus', color: '#ef4444', label: 'Clinic' },
  pharmacy: { icon: 'heart', color: '#10b981', label: 'Pharmacy' },
  supermarket: { icon: 'store', color: '#f59e0b', label: 'Supermarket' },
  mall: { icon: 'store', color: '#ec4899', label: 'Shopping Mall' },
  marketplace: { icon: 'store', color: '#f97316', label: 'Market' },
  restaurant: { icon: 'kitchen', color: '#ea580c', label: 'Restaurant' },
  cafe: { icon: 'kitchen', color: '#92400e', label: 'Café' },
  bank: { icon: 'landmark', color: '#1d4ed8', label: 'Bank' },
  atm: { icon: 'creditCard', color: '#3b82f6', label: 'ATM' },
  bus_station: { icon: 'car', color: '#059669', label: 'Bus Station' },
  train_station: { icon: 'ticket', color: '#0891b2', label: 'Train Station' },
  parking: { icon: 'car', color: '#6366f1', label: 'Parking' },
  park: { icon: 'tree', color: '#16a34a', label: 'Park' },
  gym: { icon: 'bolt', color: '#9333ea', label: 'Gym' },
  place_of_worship: { icon: 'landmark', color: '#78716c', label: 'Place of Worship' },
  kindergarten: { icon: 'users', color: '#f472b6', label: 'Kindergarten' },
  police: { icon: 'shield', color: '#1e3a5f', label: 'Police' },
};

/** An Overpass element: a node (lat/lon) or a way with its centre. */
export interface OverpassElement {
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string | undefined>;
}

export interface NearbyPoi {
  /** HTML-escaped once (as the old marker code did). */
  name: string;
  lat: number;
  lng: number;
  category: NearbyPoiCategory;
  /** Straight-line distance from the property, metres (rounded). */
  dist: number;
}

/** Escape HTML special characters to prevent XSS in innerHTML templates */
export const escapeHtml = (str: string): string =>
  str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** The Overpass QL query for named places within 800 m. */
export function nearbyPoiQuery(latitude: number, longitude: number): string {
    const radius = 800; // 800m radius
    const query = `
      [out:json][timeout:25];
      (
        node["amenity"~"university|school|hospital|clinic|pharmacy|restaurant|cafe|bank|place_of_worship|kindergarten|police"](around:${radius},${latitude},${longitude});
        node["shop"~"supermarket|mall|marketplace"](around:${radius},${latitude},${longitude});
        node["leisure"~"park|fitness_centre"](around:${radius},${latitude},${longitude});
        node["public_transport"~"station|stop_position"](around:${radius},${latitude},${longitude});
        node["railway"="station"](around:${radius},${latitude},${longitude});
        node["amenity"="bus_station"](around:${radius},${latitude},${longitude});
        node["amenity"="parking"](around:${radius},${latitude},${longitude});
        way["amenity"~"university|school|hospital"](around:${radius},${latitude},${longitude});
        way["shop"~"supermarket|mall"](around:${radius},${latitude},${longitude});
        way["leisure"="park"](around:${radius},${latitude},${longitude});
      );
      out center 50;
    `;
    return query;
}

/** Which of NEARBY_POI_CATEGORIES a place belongs to ('' for none). */
export function poiCategoryKey(tags: OverpassElement['tags']): string {
  let category = '';
  const amenity = tags?.amenity;
  const shop = tags?.shop;
  const leisure = tags?.leisure;
  const transport = tags?.public_transport;
  const railway = tags?.railway;

  if (amenity === 'university') category = 'university';
  else if (amenity === 'school') category = 'school';
  else if (amenity === 'hospital') category = 'hospital';
  else if (amenity === 'clinic' || amenity === 'doctors') category = 'clinic';
  else if (amenity === 'pharmacy') category = 'pharmacy';
  else if (amenity === 'restaurant') category = 'restaurant';
  else if (amenity === 'cafe') category = 'cafe';
  else if (amenity === 'bank') category = 'bank';
  else if (amenity === 'bus_station') category = 'bus_station';
  else if (amenity === 'parking') category = 'parking';
  else if (amenity === 'place_of_worship') category = 'place_of_worship';
  else if (amenity === 'kindergarten') category = 'kindergarten';
  else if (amenity === 'police') category = 'police';
  else if (shop === 'supermarket') category = 'supermarket';
  else if (shop === 'mall') category = 'mall';
  else if (shop === 'marketplace') category = 'marketplace';
  else if (leisure === 'park') category = 'park';
  else if (leisure === 'fitness_centre') category = 'gym';
  else if (transport === 'station' || railway === 'station') category = 'train_station';
  else if (transport === 'stop_position') category = 'bus_station';
  return category;
}

/**
 * The named, categorised places in an Overpass answer, de-duplicated by name
 * and approximate position, with their distance from (latitude, longitude).
 */
export function nearbyPoisFrom(elements: OverpassElement[], latitude: number, longitude: number): NearbyPoi[] {
  const pois: NearbyPoi[] = [];
  const seen = new Set<string>(); // Avoid duplicates

  for (const el of elements) {
    const elLat = el.lat || el.center?.lat;
    const elLng = el.lon || el.center?.lon;
    if (!elLat || !elLng) continue;

    const name = el.tags?.name ? escapeHtml(String(el.tags.name)) : '';
    if (!name) continue; // Skip unnamed POIs

    // Deduplicate by name+approximate location
    const key = `${name}-${Math.round(elLat * 1000)}-${Math.round(elLng * 1000)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const category = poiCategoryKey(el.tags);
    if (!category || !NEARBY_POI_CATEGORIES[category]) continue;

    // Calculate distance
    const dLat = (elLat - latitude) * 111320;
    const dLng = (elLng - longitude) * 111320 * Math.cos(latitude * Math.PI / 180);
    const dist = Math.round(Math.sqrt(dLat * dLat + dLng * dLng));

    pois.push({ name, lat: elLat, lng: elLng, category: NEARBY_POI_CATEGORIES[category], dist });
  }
  return pois;
}
