import { describe, expect, it } from 'vitest';
import type { BusinessListing } from '@/src/shared/types/businessListing.types';
import { directionsUrl, geocodeAddress, listingCoords, listingsKey } from '../domain/mapCoords';

const listing = (over: Partial<BusinessListing>): BusinessListing =>
  ({ id: 'a', name: 'Drita', city: 'Prishtina', country: 'Kosovo', services: [], ...over }) as BusinessListing;

describe('map coordinates', () => {
  it('prefers stored coordinates, then geocoded ones', () => {
    expect(listingCoords({ ...listing({ latitude: 1, longitude: 2 }), _geocodedLat: 5, _geocodedLng: 6 })).toEqual({ lat: 1, lng: 2 });
    expect(listingCoords({ ...listing({}), _geocodedLat: 5, _geocodedLng: 6 })).toEqual({ lat: 5, lng: 6 });
    expect(listingCoords(listing({}))).toBeNull();
  });

  it('geocodes the parts of the address that are set', () => {
    expect(geocodeAddress(listing({ address: 'Rr. B' }))).toBe('Rr. B, Prishtina, Kosovo');
    expect(geocodeAddress(listing({ city: '', country: '' }))).toBe('');
  });

  it('keys a set of listings whatever their order', () => {
    expect(listingsKey([listing({ id: 'b' }), listing({ id: 'a' })])).toBe('a,b');
  });

  it('gives directions by coordinates, else by address', () => {
    expect(directionsUrl(listing({ latitude: 1, longitude: 2 }))).toBe('https://www.google.com/maps/dir/?api=1&destination=1,2');
    expect(directionsUrl(listing({}))).toBe(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(' Prishtina, Kosovo')}`);
  });
});
