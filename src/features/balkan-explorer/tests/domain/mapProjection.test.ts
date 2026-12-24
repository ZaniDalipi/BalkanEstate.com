import { describe, expect, it } from 'vitest';
import { BALKAN_COUNTRIES } from '@/src/shared/geo/countries';
import { BALKAN_MAP_GEOMETRY as G } from '../../data/balkanMapGeometry.generated';
import { countryGeometry, dotsFor } from '../../data/balkanMap';
import {
  FULL_VIEW, MAP_HEIGHT, MAP_WIDTH, arcPath, boundsToRect, dotsPath, focusView, pointInView, projectLngLat, unprojectPoint,
} from '../../domain/mapProjection';

describe('mapProjection', () => {
  it('matches the size the geometry was generated at', () => {
    expect(MAP_WIDTH).toBe(G.width);
    expect(MAP_HEIGHT).toBe(G.height);
  });

  it('round-trips a coordinate', () => {
    const back = unprojectPoint(projectLngLat(21.4254, 41.9981));
    expect(back.lng).toBeCloseTo(21.4254, 6);
    expect(back.lat).toBeCloseTo(41.9981, 6);
  });

  it('puts every country\'s drawn anchor inside that country\'s configured bounds', () => {
    for (const country of Object.values(BALKAN_COUNTRIES)) {
      const geo = countryGeometry(country.code);
      expect(geo, country.code).not.toBeNull();
      const { lng, lat } = unprojectPoint(geo!.anchor);
      const [[south, west], [north, east]] = country.bounds;
      expect(lat, `${country.code} lat`).toBeGreaterThan(south);
      expect(lat, `${country.code} lat`).toBeLessThan(north);
      expect(lng, `${country.code} lng`).toBeGreaterThan(west);
      expect(lng, `${country.code} lng`).toBeLessThan(east);
    }
  });

  it('places known cities on the right side of the drawn borders', () => {
    // Skopje is east of Tirana, Belgrade north of Skopje, Athens south of both.
    const p = (lng: number, lat: number) => projectLngLat(lng, lat);
    expect(p(21.43, 41.99).x).toBeGreaterThan(p(19.82, 41.33).x);
    expect(p(20.46, 44.79).y).toBeLessThan(p(21.43, 41.99).y);
    expect(p(23.73, 37.98).y).toBeGreaterThan(p(21.43, 41.99).y);
  });

  it('frames a country in the map\'s own aspect ratio and never outside the map', () => {
    for (const country of Object.values(BALKAN_COUNTRIES)) {
      const v = focusView(boundsToRect(country.bounds));
      expect(v.w / v.h).toBeCloseTo(MAP_WIDTH / MAP_HEIGHT, 6);
      expect(v.x).toBeGreaterThanOrEqual(0);
      expect(v.y).toBeGreaterThanOrEqual(0);
      expect(v.x + v.w).toBeLessThanOrEqual(MAP_WIDTH + 1e-6);
      expect(v.y + v.h).toBeLessThanOrEqual(MAP_HEIGHT + 1e-6);
      expect(v.w).toBeLessThanOrEqual(FULL_VIEW.w);
    }
  });

  it('reads a point\'s place in a view as percentages', () => {
    expect(pointInView({ x: 500, y: 554 }, FULL_VIEW)).toEqual({ left: 50, top: 50 });
  });

  it('draws a curve that starts and ends on its points', () => {
    expect(arcPath({ x: 0, y: 0 }, { x: 100, y: 0 })).toMatch(/^M0 0Q50 .+ 100 0$/);
  });

  it('expands dot runs into one zero-length dash per dot', () => {
    expect(dotsPath([2, 3, 2], 10)).toBe('M35.0 25.0h0M45.0 25.0h0');
    expect(dotsFor('MK').match(/h0/g)!.length).toBeGreaterThan(50);
  });
});
