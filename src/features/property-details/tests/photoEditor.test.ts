import { describe, expect, it } from 'vitest';
import { cacheBustedUrl, EDITOR_COLOR_PRESETS, fitPhoto, toPhotoPoint } from '../domain/photoEditor';

describe('photo editor rules', () => {
  it('adds the cache buster as the first or a further parameter', () => {
    expect(cacheBustedUrl('https://x.test/a.jpg', 5)).toBe('https://x.test/a.jpg?_cb=5');
    expect(cacheBustedUrl('https://x.test/a.jpg?w=1', 5)).toBe('https://x.test/a.jpg?w=1&_cb=5');
  });

  it('fits a photo at 95%, centred, by its tighter side', () => {
    expect(fitPhoto({ width: 800, height: 600 }, { width: 1600, height: 1200 })).toEqual({ zoom: 0.475, offset: { x: 20, y: 15 } });
    const tall = fitPhoto({ width: 800, height: 600 }, { width: 600, height: 1200 });
    expect(tall.zoom).toBeCloseTo(0.475);
    expect(tall.offset.y).toBeCloseTo(15);
    expect(tall.offset.x).toBeCloseTo((800 - 600 * 0.475) / 2);
  });

  it('maps a pointer to photo pixels', () => {
    expect(toPhotoPoint({ x: 70, y: 115 }, { left: 10, top: 5 }, { x: 10, y: 10 }, 0.5)).toEqual({ x: 100, y: 200 });
  });

  it('offers six pen colours, red first', () => {
    expect(EDITOR_COLOR_PRESETS).toHaveLength(6);
    expect(EDITOR_COLOR_PRESETS[0]).toBe('#FF0000');
  });
});
