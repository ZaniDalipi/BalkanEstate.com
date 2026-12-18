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
