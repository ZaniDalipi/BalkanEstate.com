import { describe, it, expect } from 'vitest';
import { angleBetween, clampTilt, mapIdOptions, MAX_TILT_DEG, normalHeading, shortestTurn } from './mapCamera';

describe('mapIdOptions', () => {
  it('turns on turning and tilting itself, whatever the map ID is set to in Google Cloud', () => {
    expect(mapIdOptions('abc')).toEqual({
      mapId: 'abc', renderingType: 'VECTOR', headingInteractionEnabled: true, tiltInteractionEnabled: true,
    });
  });

  it('leaves the picture map alone when there is no map ID', () => {
    expect(mapIdOptions(undefined)).toEqual({});
  });
});

describe('angles', () => {
  it('keeps headings within a circle and tilt within what Google draws', () => {
    expect(normalHeading(-45)).toBe(315);
    expect(normalHeading(720)).toBe(0);
    expect(clampTilt(-10)).toBe(0);
    expect(clampTilt(90)).toBe(MAX_TILT_DEG);
  });

  it('turns the short way round, across north', () => {
    expect(shortestTurn(350, 20)).toBe(30);
    expect(shortestTurn(20, 350)).toBe(-30);
  });

  it('starts and lands exactly on the asked angles', () => {
    const from = { heading: 315, tilt: 0 };
    const to = { heading: 0, tilt: 45 };
    expect(angleBetween(from, to, 0)).toEqual(from);
    expect(angleBetween(from, to, 1)).toEqual(to);
    expect(angleBetween(from, to, 0.5).heading).toBeGreaterThan(315);
  });
});
