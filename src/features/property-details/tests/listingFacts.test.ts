import { describe, expect, it } from 'vitest';
import type { Property } from '@/src/shared/types/models';
import { directionsApps, hasMapCoords, mapsDestination, searchCountryKey } from '../domain/directions';
import { answeredFeatures, humanisePropertyType, knownDistances, rentPeriodSuffix } from '../domain/listingFacts';

const place = { lat: 42.44, lng: 19.26, address: 'Ulica 2', city: 'Podgorica', country: 'Montenegro' };

describe('directions', () => {
  it('uses real coordinates, else the written address', () => {
    expect(hasMapCoords(0, 0)).toBe(false);
    expect(hasMapCoords(95, 10)).toBe(false);
    expect(mapsDestination(place)).toBe('42.44,19.26');
    expect(mapsDestination({ ...place, lat: 0, lng: 0, address: '' })).toBe('Podgorica%2C%20Montenegro');
  });

  it('offers Google, Apple and Waze; Waze searches by text without coordinates', () => {
    expect(directionsApps('1,2', true).map(a => a.url)).toEqual([
      'https://www.google.com/maps/dir/?api=1&destination=1,2',
      'https://maps.apple.com/?daddr=1,2&dirflg=d',
      'https://waze.com/ul?ll=1,2&navigate=yes',
    ]);
    expect(directionsApps('Tirana', false)[2].url).toBe('https://waze.com/ul?q=Tirana&navigate=yes');
  });

  it("finds the search's country key by name, any case", () => {
    expect(searchCountryKey('MONTENEGRO')).toBe('montenegro');
    expect(searchCountryKey('Atlantis')).toBe('any');
  });
});

describe('listing facts', () => {
  it('names a type and a rent period', () => {
    expect(humanisePropertyType('luxury-villa')).toBe('luxury villa');
    expect(humanisePropertyType(3)).toBe('');
    expect([rentPeriodSuffix('weekly'), rentPeriodSuffix('daily'), rentPeriodSuffix(undefined)]).toEqual(['wk', 'day', 'mo']);
  });

  it('lists the answered features in order, and the known distances', () => {
    const p = { hasPool: false, hasBalcony: true, petsAllowed: true, distanceToSea: 0.5, distanceToCenter: 0 } as Property;
    expect(answeredFeatures(p).map(f => [f.field, f.available, f.yesKey])).toEqual([
      ['hasBalcony', true, 'available'], ['hasPool', false, 'available'], ['petsAllowed', true, 'details.yes'],
    ]);
    expect(knownDistances(p).map(d => [d.field, d.km])).toEqual([['distanceToCenter', 0], ['distanceToSea', 0.5]]);
  });
});
