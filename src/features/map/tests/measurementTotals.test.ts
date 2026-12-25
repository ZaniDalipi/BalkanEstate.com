import { describe, expect, it } from 'vitest';
import { closeThreshold, measurementTotals, previewPath } from '../domain/measurementTotals';
import { calculateDistance } from '../domain/measureMath';

const a = { lat: 42, lng: 21 };
const b = { lat: 42.001, lng: 21 };
const c = { lat: 42.001, lng: 21.00134 };

describe('measuring tool totals', () => {
  it('closes within about 50 m at zoom 15, never under 5 m', () => {
    expect(closeThreshold(15)).toBe(100);
    expect(closeThreshold(17)).toBeCloseTo(44.44, 2);
    expect(closeThreshold(25)).toBe(5);
  });

  it('an open line: its length, and the distance on to the cursor', () => {
    const t = measurementTotals([a, b], false, c);
    expect(t.totalDistance).toBeCloseTo(calculateDistance(a, b), 6);
    expect(t.perimeter).toBe(t.totalDistance);
    expect(t.area).toBe(0);
    expect(t.previewDistance).toBeCloseTo(calculateDistance(b, c), 6);
  });

  it('a closed shape: the way back counts, an area, no cursor distance', () => {
    const t = measurementTotals([a, b, c], true, c);
    expect(t.perimeter).toBeCloseTo(t.totalDistance + calculateDistance(c, a), 6);
    expect(t.area).toBeGreaterThan(5000);
    expect(t.previewDistance).toBe(0);
  });

  it('the preview line runs on to the cursor only while drawing', () => {
    expect(previewPath([a, b], false, c)).toEqual([a, b, c]);
    expect(previewPath([a, b], true, c)).toEqual([a, b]);
    expect(previewPath([], false, c)).toEqual([]);
    expect(previewPath([a], false, null)).toEqual([a]);
  });
});
