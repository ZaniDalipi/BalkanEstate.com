import { useEffect, useMemo, useRef, useState } from 'react';
import type { BusinessListing } from '@/src/shared/types/businessListing.types';
import {
  geocodeAddress, listingCoords, listingsKey, type GeocodedListing, type LatLng,
} from '../../domain/mapCoords';

// Kept across renders and mounts so an address is geocoded once.
const geocodeCache = new Map<string, LatLng>();

function geocode(geocoder: google.maps.Geocoder, address: string): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    geocoder.geocode({ address }, (res, status) => {
      if (status === google.maps.GeocoderStatus.OK && res && res.length > 0) {
        const location = res[0].geometry.location;
        resolve({ lat: location.lat(), lng: location.lng() });
      } else {
        reject(new Error(status));
      }
    });
  });
}

/**
 * The listings that can be placed on the map: those with coordinates, plus
 * those whose address Google can find. Runs again only when the set of
 * listing ids changes; listings it cannot place are left out.
 */
export function useGeocodedListings(listings: BusinessListing[], isLoaded: boolean) {
  const [geocoded, setGeocoded] = useState<GeocodedListing[]>([]);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const geocoderRef = useRef<google.maps.Geocoder | null>(null);
  const lastKeyRef = useRef('');
  const listingsRef = useRef(listings);
  listingsRef.current = listings;
  const key = useMemo(() => listingsKey(listings), [listings]);

  useEffect(() => {
    const current = listingsRef.current;
    if (!isLoaded || current.length === 0) return;
    if (lastKeyRef.current === key) return;
    lastKeyRef.current = key;

    if (!geocoderRef.current) geocoderRef.current = new google.maps.Geocoder();
    const geocoder = geocoderRef.current;
    let cancelled = false;

    const geocodeAll = async () => {
      setIsGeocoding(true);
      const results: GeocodedListing[] = [];
      for (const listing of current) {
        if (cancelled) break;
        if (listing.latitude != null && listing.longitude != null) { results.push(listing); continue; }
        const address = geocodeAddress(listing);
        if (!address) continue;
        const cached = geocodeCache.get(address);
        if (cached) { results.push({ ...listing, _geocodedLat: cached.lat, _geocodedLng: cached.lng }); continue; }
        try {
          const coords = await geocode(geocoder, address);
          geocodeCache.set(address, coords);
          results.push({ ...listing, _geocodedLat: coords.lat, _geocodedLng: coords.lng });
        } catch {
          // A listing that cannot be geocoded is left off the map.
        }
      }
      if (!cancelled) {
        setGeocoded(results);
        setIsGeocoding(false);
      }
    };

    void geocodeAll();
    return () => { cancelled = true; };
  }, [isLoaded, key]);

  const mappable = useMemo(() => geocoded.filter(l => listingCoords(l) !== null), [geocoded]);
  return { mappable, isGeocoding };
}
