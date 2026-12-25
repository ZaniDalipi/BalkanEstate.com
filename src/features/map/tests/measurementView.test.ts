import { describe, expect, it } from 'vitest';
import { averagePoint, measurementsCenter, usagePercent } from '../domain/measurementView';

describe('measurement view rules', () => {
  it('averages points, and centres the map on every point or the Balkans', () => {
    expect(averagePoint([{ lat: 40, lng: 18 }, { lat: 42, lng: 20 }])).toEqual([41, 19]);
    expect(measurementsCenter([{ points: [{ lat: 40, lng: 18 }] }, { points: [{ lat: 42, lng: 20 }, { lat: 44, lng: 22 }] }])).toEqual([42, 20]);
    expect(measurementsCenter([])).toEqual([42, 21]);
    expect(measurementsCenter([{ points: [] }])).toEqual([42, 21]);
  });

  it('caps the usage at 100 percent', () => {
    expect([usagePercent(1, 4), usagePercent(6, 5)]).toEqual([25, 100]);
  });
});
