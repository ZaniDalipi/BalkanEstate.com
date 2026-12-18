import { COVERAGE_LINKS } from './explorerCountries';
import { MAP_HEIGHT, MAP_WIDTH, arcPath, type Point } from './mapProjection';

export interface CoverageArc {
  id: string;
  /** ISO codes of the two countries it joins. */
  a: string;
  b: string;
  /** SVG path of the curve. */
  d: string;
  /** Seconds after the reveal starts that this curve is drawn (they draw one after another). */
  delay: number;
}

/** Few lights run at once at rest: each is a running animation. */
export const MAX_RESTING_LIGHTS = 5;

/** Launch-style arcs: every curve leans toward the middle of the map, so the links rise inward like trajectories. */
export function leaningArc(from: Point, to: Point, bow: number): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const mx = (from.x + to.x) / 2 - MAP_WIDTH / 2;
  const my = (from.y + to.y) / 2 - MAP_HEIGHT / 2;
  // The control point is offset by (-dy, dx) * bow: pick the sign that moves it toward the centre.
  const toward = -(-dy * mx + dx * my) >= 0 ? 1 : -1;
  return arcPath(from, to, Math.abs(bow) * toward);
}

/** The coverage links between the countries whose anchors are known, as curves. */
export function coverageArcs(anchors: Readonly<Record<string, Point>>): CoverageArc[] {
  return COVERAGE_LINKS.flatMap(([a, b], i) => {
    const from = anchors[a];
    const to = anchors[b];
    return from && to ? [{ id: `${a}-${b}`, a, b, d: leaningArc(from, to, 0.3), delay: 0.9 + i * 0.12 }] : [];
  });
}

/** Whether a link stays lit: with a country in focus only its own links do; otherwise all. */
export const isLitArc = (arc: CoverageArc, focusCode: string | null) => !focusCode || arc.a === focusCode || arc.b === focusCode;

/** The links that carry a travelling light: the focused country's, or the first few at rest. */
export const arcsWithLights = (arcs: readonly CoverageArc[], focusCode: string | null): CoverageArc[] =>
  focusCode ? arcs.filter((arc) => isLitArc(arc, focusCode)) : arcs.slice(0, MAX_RESTING_LIGHTS);
