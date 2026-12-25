import { describe, expect, it } from 'vitest';
import {
  fallbackOffset,
  keyTarget,
  percentOf,
  quantize,
  ratioAtX,
  ratioOf,
  thumbCentrePx,
  trackPositionPx,
} from '../domain/sliderMath';

describe('slider maths', () => {
  it('snaps to the step, clamps, and trims float noise', () => {
    expect(quantize(37, 0, 100, 25)).toBe(25);
    expect(quantize(38, 0, 100, 25)).toBe(50);
    expect(quantize(140, 0, 100, 25)).toBe(100);
    expect(quantize(0.30000000000000004, 0, 1, 0.1)).toBe(0.3);
    expect(quantize(3.7, 0, 10, 0)).toBe(3.7);
  });

  it('places a value as a percent and a ratio, 0 for a degenerate range', () => {
    expect(percentOf(25, 0, 200)).toBe(12.5);
    expect(percentOf(5, 5, 5)).toBe(0);
    expect(percentOf(Number.NaN, 0, 10)).toBe(0);
    expect(ratioOf(300, 0, 200)).toBe(1);
    expect(ratioOf(-1, 0, 200)).toBe(0);
  });

  it('writes the first-paint offset with the thumb inset', () => {
    expect(fallbackOffset(0, 28)).toBe('calc(0% + 14px)');
    expect(fallbackOffset(100, 28)).toBe('calc(100% - 14px)');
    expect(fallbackOffset(50, 28)).toBe('calc(50% + 0px)');
    expect(fallbackOffset(40, 0)).toBe('40%');
  });

  it('maps between pixels and positions', () => {
    expect(trackPositionPx(0.5, 300, 28)).toBe(150);
    expect(trackPositionPx(2, 300, 28)).toBe(286);
    expect(trackPositionPx(1 / 3, 100, 10)).toBe(35);
    expect(thumbCentrePx(0.5, 300, 28)).toBe(150);
    expect(thumbCentrePx(1, 10, 28)).toBe(15);
    expect(ratioAtX(150, 0, 0, 300, 28)).toBe(0.5);
    expect(ratioAtX(160, 10, 0, 300, 28)).toBe(0.5);
    expect(ratioAtX(-50, 0, 0, 300, 28)).toBe(0);
  });

  it('turns keys into targets', () => {
    expect(['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Tab']
      .map(key => keyTarget(key, 50, 0, 100, 1))).toEqual([51, 51, 49, 49, 60, 40, 0, 100, null]);
    expect(keyTarget('ArrowRight', 5, 0, 10, 0)).toBeCloseTo(5.1, 10);
    expect(keyTarget('PageUp', 5, 0, 10, 5)).toBe(10);
  });
});
