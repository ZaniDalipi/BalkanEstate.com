/**
 * The map's projection, as pure functions.
 *
 * Web Mercator over `REGION`, scaled to a 1000-unit-wide space. The generated
 * geometry (data/balkanMapGeometry.generated.ts) was projected with the same
 * numbers by scripts/generate-balkan-map.mjs, so a latitude/longitude from the
 * app's own data lands on the same pixel as the drawn coastline.
 */

export interface Point { x: number; y: number }
export interface ViewBox { x: number; y: number; w: number; h: number }
export type Bounds = readonly [readonly [number, number], readonly [number, number]];

/** Keep in step with REGION in scripts/generate-balkan-map.mjs. */
export const REGION = { west: 12.9, east: 29.9, south: 34.6, north: 48.6 } as const;
export const MAP_WIDTH = 1000;

const RAD = Math.PI / 180;
const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * RAD) / 2));
const SCALE = MAP_WIDTH / ((REGION.east - REGION.west) * RAD);
const Y_TOP = mercatorY(REGION.north);

export const MAP_HEIGHT = Math.round((Y_TOP - mercatorY(REGION.south)) * SCALE);
export const FULL_VIEW: ViewBox = { x: 0, y: 0, w: MAP_WIDTH, h: MAP_HEIGHT };
const ASPECT = MAP_WIDTH / MAP_HEIGHT;
/** The wide frame used from `lg` up: the map's full width, cropped top and bottom (the edges fade out). */
export const WIDE_ASPECT = 1.25;
export const WIDE_VIEW: ViewBox = { x: 0, y: 90, w: MAP_WIDTH, h: MAP_WIDTH / WIDE_ASPECT };

export function projectLngLat(lng: number, lat: number): Point {
  return { x: (lng - REGION.west) * RAD * SCALE, y: (Y_TOP - mercatorY(lat)) * SCALE };
}

export function unprojectPoint({ x, y }: Point): { lng: number; lat: number } {
  const lng = x / (RAD * SCALE) + REGION.west;
  const lat = (2 * Math.atan(Math.exp(Y_TOP - y / SCALE)) - Math.PI / 2) / RAD;
  return { lng, lat };
}

/** A country's `[[south, west], [north, east]]` corners as a rectangle in map units. */
export function boundsToRect(bounds: Bounds): ViewBox {
  const sw = projectLngLat(bounds[0][1], bounds[0][0]);
  const ne = projectLngLat(bounds[1][1], bounds[1][0]);
  return { x: sw.x, y: ne.y, w: ne.x - sw.x, h: sw.y - ne.y };
}

/**
 * The view that frames `rect` with breathing room, in the map's own aspect
 * ratio (so percentages of the view stay linear) and never outside the map.
 */
export function focusView(rect: ViewBox, { padding = 0.28, minWidth = 300, aspect = ASPECT } = {}): ViewBox {
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;
  const w = Math.min(MAP_WIDTH, Math.max(minWidth, rect.w * (1 + padding), rect.h * (1 + padding) * aspect));
  const h = w / aspect;
  return {
    x: Math.min(Math.max(cx - w / 2, 0), MAP_WIDTH - w),
    y: Math.min(Math.max(cy - h / 2, 0), MAP_HEIGHT - h),
    w,
    h,
  };
}

/** Where a map point sits inside `view`, as percentages of the view's box. */
export function pointInView(point: Point, view: ViewBox): { left: number; top: number } {
  return { left: ((point.x - view.x) / view.w) * 100, top: ((point.y - view.y) / view.h) * 100 };
}

/** A gently bowed curve between two points: a quadratic Bézier, bowed to one side. */
export function arcPath(from: Point, to: Point, bow = 0.22): string {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const cx = mx - dy * bow;
  const cy = my + dx * bow;
  const r = (n: number) => Math.round(n * 10) / 10;
  return `M${r(from.x)} ${r(from.y)}Q${r(cx)} ${r(cy)} ${r(to.x)} ${r(to.y)}`;
}

/** Dot rows from the generated geometry ([row, firstColumn, count] triples) as one path of zero-length dashes. */
export function dotsPath(runs: readonly number[], step: number): string {
  let d = '';
  for (let i = 0; i < runs.length; i += 3) {
    const y = ((runs[i] + 0.5) * step).toFixed(1);
    for (let k = 0; k < runs[i + 2]; k += 1) d += `M${((runs[i + 1] + k + 0.5) * step).toFixed(1)} ${y}h0`;
  }
  return d;
}
