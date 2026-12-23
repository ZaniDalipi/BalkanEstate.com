import { describe, expect, it } from 'vitest';
import { mapFloorCount } from '../domain/mapFloorCount';

describe('mapFloorCount', () => {
  it('draws the listing floor as the top floor when the building floor count is missing', () => {
    expect(mapFloorCount(6, undefined)).toBe(6);
    expect(mapFloorCount(3, null)).toBe(3);
    expect(mapFloorCount(3, 0)).toBe(3);
  });

  it('keeps the building floor count when there is one', () => {
    expect(mapFloorCount(3, 8)).toBe(8);
    expect(mapFloorCount(undefined, 8)).toBe(8);
  });

  it('draws no building for a ground floor or no floor', () => {
    expect(mapFloorCount(0, undefined)).toBeUndefined();
    expect(mapFloorCount(undefined, undefined)).toBeUndefined();
  });
});
