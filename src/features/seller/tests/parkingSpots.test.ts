import { describe, it, expect } from 'vitest';
import {
  DEFAULT_INCLUDED_PARKING_SPOTS,
  MAX_INCLUDED_PARKING_SPOTS,
  hasParkingSpots,
  parkingSpotsMode,
  spotsAfterToggle,
} from '../domain/parkingSpots';

describe('parkingSpotsMode', () => {
  it.each(['house', 'apartment', 'villa', 'luxury-villa', 'commercial', 'other'])(
    'asks a %s whether parking is included',
    (type) => expect(parkingSpotsMode(type)).toBe('included'),
  );

  it('asks a parking listing how many spaces it sells', () => {
    expect(parkingSpotsMode('parking')).toBe('sold');
  });

  it('does not ask a plot of land about parking', () => {
    expect(parkingSpotsMode('land')).toBe('none');
  });
});

describe('hasParkingSpots', () => {
  it('reads only a positive number as having parking', () => {
    expect(hasParkingSpots(2)).toBe(true);
    expect(hasParkingSpots(0)).toBe(false);
    expect(hasParkingSpots(-1)).toBe(false);
    expect(hasParkingSpots(undefined)).toBe(false);
    expect(hasParkingSpots(Number.NaN)).toBe(false);
  });
});

describe('spotsAfterToggle', () => {
  it('starts at one spot when parking is turned on', () => {
    expect(spotsAfterToggle(true, 0)).toBe(DEFAULT_INCLUDED_PARKING_SPOTS);
  });

  it('keeps a count already entered', () => {
    expect(spotsAfterToggle(true, 3)).toBe(3);
  });

  it('caps an absurd count', () => {
    expect(spotsAfterToggle(true, 500)).toBe(MAX_INCLUDED_PARKING_SPOTS);
  });

  it('stores zero when parking is turned off', () => {
    expect(spotsAfterToggle(false, 3)).toBe(0);
  });
});
