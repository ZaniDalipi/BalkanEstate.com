import { describe, it, expect } from 'vitest';
import { tiltFromPointer, MAX_TILT } from './tiltFromPointer';

describe('tiltFromPointer', () => {
  it('stays flat with the pointer in the middle', () => {
    const t = tiltFromPointer(500, 400, 1000, 800);
    expect(t.rotateX).toBeCloseTo(0);
    expect(t.rotateY).toBeCloseTo(0);
  });
  it('leans toward the corner the pointer is in, up to the limit', () => {
    expect(tiltFromPointer(1000, 0, 1000, 800)).toEqual({ rotateY: MAX_TILT.sideways, rotateX: MAX_TILT.upDown });
    expect(tiltFromPointer(-50, 900, 1000, 800)).toEqual({ rotateY: -MAX_TILT.sideways, rotateX: -MAX_TILT.upDown });
  });
  it('does not divide by a zero-sized viewport', () => {
    expect(tiltFromPointer(10, 10, 0, 0)).toEqual({ rotateY: 0, rotateX: -0 });
  });
});
