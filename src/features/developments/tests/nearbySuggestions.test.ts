import { describe, expect, it } from 'vitest';
import type { Poi } from '@/src/features/map/domain/poi/poiTypes';
import { distanceKm, searchBounds, suggestNearby, travelEstimate } from '../domain/nearbySuggestions';

const home = { lat: 41.9981, lng: 21.4254 };
const poi = (id: string, category: Poi['category'], lat: number, lng: number, name = id): Poi => ({ id, name, category, lat, lng, rank: 1 });

describe('nearby suggestions', () => {
  it('measures straight-line distance', () => {
    expect(distanceKm(home, { lat: home.lat + 0.009, lng: home.lng })).toBeCloseTo(1, 1);
  });

  it('walks short distances and drives long ones, never 0 minutes', () => {
    expect(travelEstimate(0)).toEqual({ minutes: 1, mode: 'walk' });
    expect(travelEstimate(0.5)).toEqual({ minutes: 9, mode: 'walk' });
    expect(travelEstimate(5)).toEqual({ minutes: 16, mode: 'drive' });
  });

  it('suggests the nearest place of each kind not listed yet, quickest first', () => {
    const pois = [
      poi('far school', 'education', home.lat + 0.01, home.lng),
      poi('near school', 'education', home.lat + 0.002, home.lng),
      poi('park', 'park', home.lat + 0.004, home.lng),
      poi('bus', 'transport', home.lat + 0.001, home.lng),
      poi('church', 'worship', home.lat + 0.001, home.lng),
    ];
    const out = suggestNearby(pois, home, ['transit']);
    expect(out.map((s) => [s.kind, s.name])).toEqual([['school', 'near school'], ['park', 'park']]);
    expect(out[0]).toMatchObject({ mode: 'walk' });
  });

  it('looks about 1.5 km around the residence', () => {
    const b = searchBounds(home.lat, home.lng);
    expect(b.north - b.south).toBeCloseTo(0.027, 3);
    expect(b.east - b.west).toBeGreaterThan(b.north - b.south);
  });
});
