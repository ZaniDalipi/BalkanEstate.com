import { describe, expect, it } from 'vitest';
import { MIN_VIEW_WIDTH, clampView, enclosingView, isZoomedIn, layerTransform, pictureIsStale, maxViewWidth, panView, screenToMap, zoomView } from '../../domain/mapCamera';
import { FULL_VIEW, MAP_HEIGHT, MAP_WIDTH, WIDE_VIEW } from '../../domain/mapProjection';

const ratio = (v: { w: number; h: number }) => v.w / v.h;

describe('mapCamera', () => {
  it('zooms in around the anchor, keeping that point where it was on screen', () => {
    const anchor = { x: 300, y: 400 };
    const next = zoomView(FULL_VIEW, 2, anchor);
    expect(next.w).toBeCloseTo(FULL_VIEW.w / 2);
    // The anchor's fraction across the view is unchanged.
    expect((anchor.x - next.x) / next.w).toBeCloseTo((anchor.x - FULL_VIEW.x) / FULL_VIEW.w);
    expect((anchor.y - next.y) / next.h).toBeCloseTo((anchor.y - FULL_VIEW.y) / FULL_VIEW.h);
  });

  it('keeps the aspect ratio when zooming and panning', () => {
    const z = zoomView(WIDE_VIEW, 3);
    expect(ratio(z)).toBeCloseTo(ratio(WIDE_VIEW));
    expect(ratio(panView(z, 40, -25))).toBeCloseTo(ratio(WIDE_VIEW));
  });

  it('never zooms out past the whole map, nor in past the closest zoom', () => {
    expect(zoomView(FULL_VIEW, 0.2).w).toBe(maxViewWidth(ratio(FULL_VIEW)));
    expect(zoomView(FULL_VIEW, 1000).w).toBe(MIN_VIEW_WIDTH);
  });

  it('ignores a zoom factor that is not a positive number', () => {
    expect(zoomView(FULL_VIEW, 0)).toBe(FULL_VIEW);
    expect(zoomView(FULL_VIEW, Number.NaN)).toBe(FULL_VIEW);
  });

  it('keeps the view centre on the map however far it is dragged', () => {
    const z = zoomView(FULL_VIEW, 4);
    const far = panView(z, 10_000, 10_000);
    expect(far.x + far.w / 2).toBe(MAP_WIDTH);
    expect(far.y + far.h / 2).toBe(MAP_HEIGHT);
    const back = panView(z, -10_000, -10_000);
    expect(back.x + back.w / 2).toBe(0);
    expect(back.y + back.h / 2).toBe(0);
  });

  it('moves by the given map units within the limits', () => {
    const z = zoomView(FULL_VIEW, 4);
    const moved = panView(z, 30, -20);
    expect(moved.x).toBeCloseTo(z.x + 30);
    expect(moved.y).toBeCloseTo(z.y - 20);
  });

  it('clamps an out-of-range view without changing its shape', () => {
    const v = clampView({ x: -900, y: 0, w: 2000, h: 1000 });
    expect(v.w).toBe(maxViewWidth(2));
    expect(ratio(v)).toBeCloseTo(2);
  });

  it('maps a screen point to map units', () => {
    const rect = { left: 10, top: 20, width: 500, height: 554 };
    const p = screenToMap(FULL_VIEW, rect, 260, 297);
    expect(p.x).toBeCloseTo(500);
    expect(p.y).toBeCloseTo(MAP_HEIGHT / 2, 0);
  });

  it('tells a zoomed-in view from the starting one', () => {
    expect(isZoomedIn(FULL_VIEW, FULL_VIEW)).toBe(false);
    expect(isZoomedIn(zoomView(FULL_VIEW, 1.5), FULL_VIEW)).toBe(true);
  });

  it('transforms a picture of one view into another: a map point lands where the new view puts it', () => {
    const drawn = { x: 100, y: 200, w: 400, h: 300 };
    const wanted = zoomView(drawn, 2, { x: 250, y: 260 });
    const { tx, ty, scale } = layerTransform(drawn, wanted);
    for (const p of [{ x: 250, y: 260 }, { x: 120, y: 450 }]) {
      // Fraction across the element, before (in the drawn view) and after the transform.
      const before = { x: (p.x - drawn.x) / drawn.w, y: (p.y - drawn.y) / drawn.h };
      const after = { x: before.x * scale + tx / 100, y: before.y * scale + ty / 100 };
      expect(after.x).toBeCloseTo((p.x - wanted.x) / wanted.w);
      expect(after.y).toBeCloseTo((p.y - wanted.y) / wanted.h);
    }
  });

  it('is the identity when the two views are the same', () => {
    expect(layerTransform(FULL_VIEW, FULL_VIEW)).toEqual({ tx: 0, ty: 0, scale: 1 });
  });

  it('encloses both ends of a flight in one view of the given aspect', () => {
    const a = { x: 0, y: 0, w: 1000, h: 1108 };
    const b = { x: 400, y: 600, w: 300, h: 332 };
    const v = enclosingView(a, b, a.w / a.h);
    for (const r of [a, b]) {
      expect(v.x).toBeLessThanOrEqual(r.x + 1e-9);
      expect(v.y).toBeLessThanOrEqual(r.y + 1e-9);
      expect(v.x + v.w).toBeGreaterThanOrEqual(r.x + r.w - 1e-9);
      expect(v.y + v.h).toBeGreaterThanOrEqual(r.y + r.h - 1e-9);
    }
    expect(ratio(v)).toBeCloseTo(ratio(a));
    expect(enclosingView(a, a, ratio(a))).toEqual(a);
  });

  it('calls a picture stale once it is magnified 2× or leaves 15% of the frame blank', () => {
    expect(pictureIsStale(FULL_VIEW, FULL_VIEW)).toBe(false);
    expect(pictureIsStale(FULL_VIEW, zoomView(FULL_VIEW, 1.8))).toBe(false);
    expect(pictureIsStale(FULL_VIEW, zoomView(FULL_VIEW, 2.2))).toBe(true);
    const near = zoomView(FULL_VIEW, 3);
    expect(pictureIsStale(near, zoomView(near, 0.9))).toBe(false);
    expect(pictureIsStale(near, zoomView(near, 0.7))).toBe(true);
    expect(pictureIsStale(near, panView(near, near.w * 0.1, 0))).toBe(false);
    expect(pictureIsStale(near, panView(near, near.w * 0.2, 0))).toBe(true);
  });
});
