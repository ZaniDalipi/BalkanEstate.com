/**
 * Where a listing is, for the map links and the directions menu: its
 * coordinates when they are real, otherwise its written address.
 */
import type { Property } from '@/src/shared/types/models';
import type { SoftIconName } from '@/src/shared/illustrations/types';
import { validateCoordinates } from '@/src/shared/utils/validation';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';

/** Real coordinates: in range, and not 0,0 (null island is never a Balkan listing). */
export const hasMapCoords = (lat: number, lng: number) =>
  (lat !== 0 || lng !== 0) && validateCoordinates(lat, lng).isValid;

type Place = Pick<Property, 'lat' | 'lng' | 'address' | 'city' | 'country'>;

/** The destination every map link uses: `lat,lng`, or the encoded address. */
export const mapsDestination = (p: Place) =>
  hasMapCoords(p.lat, p.lng)
    ? `${p.lat},${p.lng}`
    : encodeURIComponent([p.address, p.city, p.country].filter(Boolean).join(', '));

export interface DirectionsApp { name: string; icon: SoftIconName; url: string }

/**
 * The map apps offered for directions, each with a deep link they all
 * support. No origin is sent: every app starts from where the user is.
 */
export const directionsApps = (destination: string, hasCoords: boolean): DirectionsApp[] => [
  { name: 'Google Maps', icon: 'mapGrid', url: `https://www.google.com/maps/dir/?api=1&destination=${destination}` },
  { name: 'Apple Maps', icon: 'pin', url: `https://maps.apple.com/?daddr=${destination}&dirflg=d` },
  {
    name: 'Waze',
    icon: 'car',
    url: hasCoords
      ? `https://waze.com/ul?ll=${destination}&navigate=yes`
      : `https://waze.com/ul?q=${destination}&navigate=yes`,
  },
];

/** The search's country key for a country name, or `any` when it is not one of ours. */
export const searchCountryKey = (country: string) =>
  Object.keys(BALKAN_COUNTRIES).find(key => BALKAN_COUNTRIES[key].name.toLowerCase() === country.toLowerCase()) ?? 'any';
