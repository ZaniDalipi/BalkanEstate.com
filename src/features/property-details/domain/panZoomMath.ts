/** Geometry shared by the floor-plan viewer and its mini map. */

export interface Point { x: number; y: number }

/** Midpoint of one or two pointers (one pointer is its own midpoint). */
export const midpoint = (a: Point, b?: Point): Point => (b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : { x: a.x, y: a.y });

export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Where content at `pos` moves to when scaled by `k` so the point under `from` ends up
 * under `to` (`from === to` zooms about a fixed point; a moving `to` also pans).
 */
export const followPivot = (pos: Point, from: Point, to: Point, k: number): Point => ({
  x: to.x - (from.x - pos.x) * k,
  y: to.y - (from.y - pos.y) * k,
});

/**
 * Keep content of `size` within a frame: a smaller one stays inside it, a larger one
 * can't be moved past its own edges.
 */
export const clampAxis = (pos: number, size: number, frame: number) =>
  size <= frame ? Math.min(Math.max(pos, 0), frame - size) : Math.min(Math.max(pos, frame - size), 0);

/**
 * The point on the plan (percent of its width and height) under a screen point, or
 * `null` when it is off the plan.
 */
export const pointOnPlan = (
  at: Point, origin: Point, view: { scale: number; x: number; y: number }, size: { width: number; height: number },
): Point | null => {
  const x = ((at.x - origin.x - view.x) / view.scale / size.width) * 100;
  const y = ((at.y - origin.y - view.y) / view.scale / size.height) * 100;
  return x >= 0 && x <= 100 && y >= 0 && y <= 100 ? { x, y } : null;
};
