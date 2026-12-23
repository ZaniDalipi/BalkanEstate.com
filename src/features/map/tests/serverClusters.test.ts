import { describe, expect, it } from 'vitest';
import { clusterKey, clusterTarget } from '../domain/serverClusters';

const city = { lat: 41.33, lng: 19.82, count: 900, south: 41.28, west: 19.75, north: 41.38, east: 19.9 };
const viewport = { width: 1000, height: 800 };

describe('server clusters', () => {
  it('frames the listings of the tapped bubble', () => {
    const { center, zoom } = clusterTarget(city, viewport, 7);
    expect(center.lat).toBeCloseTo(41.33, 1);
    expect(zoom).toBeGreaterThan(11);
    expect(zoom).toBeLessThan(14);
  });

  it('always goes closer, and close enough to open homes on one spot', () => {
    expect(clusterTarget({ ...city, south: 35, north: 48, west: 14, east: 30 }, viewport, 7).zoom).toBe(8);
    const spot = { ...city, south: city.lat, north: city.lat, west: city.lng, east: city.lng };
    expect(clusterTarget(spot, viewport, 12).zoom).toBe(17);
  });

  it('keeps a bubble only while its spot and count are the same', () => {
    expect(clusterKey(city)).toBe(clusterKey({ ...city, east: 20 }));
    expect(clusterKey(city)).not.toBe(clusterKey({ ...city, count: 901 }));
  });
});
