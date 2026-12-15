import type { BusinessListing } from '@/src/shared/types/businessListing.types';

export interface LatLng { lat: number; lng: number }

/** A listing with the coordinates found from its address when it stores none. */
export interface GeocodedListing extends BusinessListing {
  _geocodedLat?: number;
  _geocodedLng?: number;
}

/** Where a listing sits: its stored coordinates, else the geocoded ones, else nowhere. */
export function listingCoords(listing: GeocodedListing): LatLng | null {
  if (listing.latitude != null && listing.longitude != null) return { lat: listing.latitude, lng: listing.longitude };
  if (listing._geocodedLat != null && listing._geocodedLng != null) return { lat: listing._geocodedLat, lng: listing._geocodedLng };
  return null;
}

/** The address to geocode ("address, city, country", the parts that are set); empty when none. */
export function geocodeAddress(listing: BusinessListing): string {
  return [listing.address, listing.city, listing.country].filter(Boolean).join(', ');
}

/** A stable key for a set of listings, the same whatever their order. */
export function listingsKey(listings: BusinessListing[]): string {
  return listings.map(l => l.id).sort().join(',');
}

/** Google Maps directions to the listing: by coordinates when known, by address otherwise. */
export function directionsUrl(listing: GeocodedListing): string {
  const coords = listingCoords(listing);
  const destination = coords
    ? `${coords.lat},${coords.lng}`
    : encodeURIComponent(`${listing.address || ''} ${listing.city}, ${listing.country}`);
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}
