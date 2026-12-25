import { describe, expect, it } from 'vitest';
import type { Property } from '@/src/shared/types/models';
import { computeColocatedOffsets, entranceFlight, hasValidCoordinates } from '../domain/markerPlacement';

const at = (id: string, lat: unknown, lng: unknown) => ({ id, lat, lng }) as unknown as Property;

describe('marker placement', () => {
  it('maps only real, in-range coordinates', () => {
    expect(hasValidCoordinates(at('a', 42.1, 19.2))).toBe(true);
    expect(hasValidCoordinates(at('b', null, 19.2))).toBe(false);
    expect(hasValidCoordinates(at('c', 95, 19.2))).toBe(false);
    expect(hasValidCoordinates(at('d', Number.NaN, 19.2))).toBe(false);
  });

  it('fans homes on one spot out on a ~17 m circle and leaves lone ones alone', () => {
    const offsets = computeColocatedOffsets([at('a', 42.1, 19.2), at('b', 42.100001, 19.2), at('c', 43, 20), at('x', 200, 0)]);
    expect([...offsets.keys()]).toEqual(['a', 'b']);
    expect(offsets.get('a')?.[0]).toBeCloseTo(0.00015, 8);
    expect(offsets.get('a')?.[1]).toBeCloseTo(0, 8);
    expect(offsets.get('b')?.[0]).toBeCloseTo(-0.00015, 8);
  });

  it('spreads the fly-in over at most 2 s, each marker from its own direction', () => {
    expect(entranceFlight(0, 1)).toEqual({ flyX: 400, flyY: 0, flyR: 25, delay: 0 });
    expect(entranceFlight(9, 10).delay).toBe(2000);
    expect(entranceFlight(3, 7).delay).toBe(1000);
    const a = entranceFlight(1, 10);
    const b = entranceFlight(2, 10);
    expect([a.flyX, a.flyY]).not.toEqual([b.flyX, b.flyY]);
  });
});
