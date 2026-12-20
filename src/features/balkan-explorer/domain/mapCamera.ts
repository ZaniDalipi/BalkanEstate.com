/**
 * Moving the map's camera by hand (drag, pinch, wheel, zoom buttons), as pure
 * functions over a `ViewBox`. The view keeps its aspect ratio, never zooms out
 * past the whole map or in past `MIN_VIEW_WIDTH`, and its centre stays on the
 * map, so the land can never be pushed out of sight.
 */
import { MAP_HEIGHT, MAP_WIDTH, type Point, type ViewBox } from './mapProjection';

/** The closest zoom: about a city and its neighbours. */
export const MIN_VIEW_WIDTH = 80;
/** How much one press of a zoom button zooms. */
export const ZOOM_STEP = 1.6;

const clampNumber = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi);

/** The widest the view may be in its aspect ratio: the whole map. */
export const maxViewWidth = (aspect: number) => Math.min(MAP_WIDTH, MAP_HEIGHT * aspect);

/** `view` brought back within the zoom limits, with its centre on the map. Keeps the aspect ratio. */
export function clampView(view: ViewBox): ViewBox {
  const aspect = view.w / view.h;
  const w = clampNumber(view.w, Math.min(MIN_VIEW_WIDTH, maxViewWidth(aspect)), maxViewWidth(aspect));
  const h = w / aspect;
  const cx = clampNumber(view.x + view.w / 2, 0, MAP_WIDTH);
  const cy = clampNumber(view.y + view.h / 2, 0, MAP_HEIGHT);
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** Move the view by `dx`, `dy` map units (positive moves the camera right and down). */
export function panView(view: ViewBox, dx: number, dy: number): ViewBox {
  return clampView({ ...view, x: view.x + dx, y: view.y + dy });
}

/**
 * Zoom by `factor` (above 1 zooms in) around `anchor`, a point in map units
 * that stays under the finger or cursor. Without an anchor, around the centre.
 */
export function zoomView(view: ViewBox, factor: number, anchor?: Point): ViewBox {
  if (!(factor > 0)) return view;
  const a = anchor ?? { x: view.x + view.w / 2, y: view.y + view.h / 2 };
  const aspect = view.w / view.h;
  const w = clampNumber(view.w / factor, Math.min(MIN_VIEW_WIDTH, maxViewWidth(aspect)), maxViewWidth(aspect));
  const scale = w / view.w;
  return clampView({ x: a.x - (a.x - view.x) * scale, y: a.y - (a.y - view.y) * scale, w, h: w / aspect });
}

/** Where a screen point (client pixels) falls on the map, for a frame of `rect` showing `view` edge to edge. */
export function screenToMap(view: ViewBox, rect: { left: number; top: number; width: number; height: number }, clientX: number, clientY: number): Point {
  const sx = rect.width > 0 ? view.w / rect.width : 1;
  const sy = rect.height > 0 ? view.h / rect.height : 1;
  return { x: view.x + (clientX - rect.left) * sx, y: view.y + (clientY - rect.top) * sy };
}

/** Whether the visitor has zoomed in from `base` (so a one-finger drag should pan the map, not the page). */
export const isZoomedIn = (view: ViewBox, base: ViewBox) => view.w < base.w * 0.98;

/**
 * The CSS transform that makes a picture drawn for view `drawn` show view
 * `wanted` instead (with `transform-origin: 0 0`): what a pinch shows on the
 * compositor until the map is redrawn for the new view. Translations are in
 * percent of the element's own size.
 */
export function layerTransform(drawn: ViewBox, wanted: ViewBox): { tx: number; ty: number; scale: number } {
  return {
    tx: ((drawn.x - wanted.x) / wanted.w) * 100,
    ty: ((drawn.y - wanted.y) / wanted.h) * 100,
    scale: drawn.w / wanted.w,
  };
}

/**
 * The smallest view, in `aspect`, that contains both `a` and `b`: the picture
 * drawn for a camera flight from one to the other, so every frame of the
 * flight is a crop of it (sharp when zooming out, briefly soft when zooming in).
 */
export function enclosingView(a: ViewBox, b: ViewBox, aspect: number): ViewBox {
  const x0 = Math.min(a.x, b.x);
  const y0 = Math.min(a.y, b.y);
  const x1 = Math.max(a.x + a.w, b.x + b.w);
  const y1 = Math.max(a.y + a.h, b.y + b.h);
  const w = Math.max(x1 - x0, (y1 - y0) * aspect);
  const h = w / aspect;
  return { x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h };
}

/**
 * Whether a picture drawn for `drawn`, moved and scaled to show `wanted`,
 * has become too soft (magnified past 2×) or leaves too much of the frame
 * blank (more than 15% of its width or height falls outside the picture):
 * then the map is redrawn mid-gesture.
 */
export function pictureIsStale(drawn: ViewBox, wanted: ViewBox): boolean {
  const blankX = Math.max(0, drawn.x - wanted.x) + Math.max(0, wanted.x + wanted.w - (drawn.x + drawn.w));
  const blankY = Math.max(0, drawn.y - wanted.y) + Math.max(0, wanted.y + wanted.h - (drawn.y + drawn.h));
  return drawn.w / wanted.w > 2 || blankX / wanted.w > 0.15 || blankY / wanted.h > 0.15;
}
