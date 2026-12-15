/**
 * Pan & zoom math for the explorer stage (no DOM): the content transform,
 * fitting a region into the frame, clamping and zooming at a point.
 */
import type { Bounds } from '@/src/shared/geo/polygonGeometry';

export interface PanZoomTransform {
  scale: number;
  x: number;
  y: number;
}

/** The stage's size in CSS pixels. */
export interface StageSize {
  width: number;
  height: number;
}

/** Length of a programmatic {@link flyTo} glide. */
export const FLY_MS = 900;
/** A long camera flight starts gently and settles softly (see `flyPath`). */
export const FLIGHT_EASE = 'cubic-bezier(0.45, 0.05, 0.2, 1)';

/** The CSS transform of the content layer for a pan/zoom state. */
export const transformCss = (t: PanZoomTransform): string => `translate(${t.x}px, ${t.y}px) scale(${t.scale})`;

/**
 * The transform that centres `box` (normalised 0–1 image coordinates) and
 * zooms until it fills `fill` of the frame (about half by default).
 */
export const fitBox = (box: Bounds, size: StageSize, maxScale = 4, fill = 0.5): PanZoomTransform => {
  const span = Math.max(0.02, box.maxX - box.minX, box.maxY - box.minY);
  const scale = Math.min(maxScale, Math.max(1.5, fill / span));
  const cx = ((box.minX + box.maxX) / 2) * size.width;
  const cy = ((box.minY + box.maxY) / 2) * size.height;
  return { scale, x: size.width / 2 - cx * scale, y: size.height / 2 - cy * scale };
};

/** Keep the zoomed content covering the viewport: x ∈ [w − w·s, 0]. */
export const clampTransform = (t: PanZoomTransform, size: StageSize, min = 1, max = 4): PanZoomTransform => {
  const scale = Math.min(max, Math.max(min, t.scale));
  const minX = Math.min(0, size.width - size.width * scale);
  const minY = Math.min(0, size.height - size.height * scale);
  return { scale, x: Math.min(0, Math.max(minX, t.x)), y: Math.min(0, Math.max(minY, t.y)) };
};

/** Zoom to `nextScale` keeping the content point under (px, py) fixed. */
export const zoomAt = (t: PanZoomTransform, nextScale: number, px: number, py: number): PanZoomTransform => {
  const ratio = nextScale / t.scale;
  return { scale: nextScale, x: px - (px - t.x) * ratio, y: py - (py - t.y) * ratio };
};
