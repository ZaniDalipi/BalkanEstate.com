/**
 * Pure maths behind the city price history chart: where each quarter sits,
 * the axis ticks, growth figures, and the official (BIS) summary.
 */

import type { QuarterlyPricePoint } from '@/src/shared/types/cityInsights.types';

export const CHART_WIDTH = 760;
export const CHART_HEIGHT = 280;
export const CHART_PADDING = { top: 30, right: 20, bottom: 36, left: 60 } as const;
export const PLOT_WIDTH = CHART_WIDTH - CHART_PADDING.left - CHART_PADDING.right;
export const PLOT_HEIGHT = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
export const PLOT_BOTTOM = CHART_PADDING.top + PLOT_HEIGHT;

export interface PlottedPoint {
  x: number;
  y: number;
  point: QuarterlyPricePoint;
}

export interface ChartGeometry {
  min: number;
  max: number;
  points: PlottedPoint[];
  linePath: string;
  areaPath: string;
  yTicks: Array<{ y: number; value: number }>;
  xTicks: PlottedPoint[];
}

/** Percentage change, one decimal; null when there is no usable baseline. */
export function percentChange(from: number | undefined, to: number | undefined): number | null {
  if (!from || to == null || !Number.isFinite(from) || !Number.isFinite(to)) return null;
  return parseFloat((((to - from) / from) * 100).toFixed(1));
}

/** Price change over the last `quarters` quarters; null when the history is shorter. */
export function changeOverQuarters(history: QuarterlyPricePoint[], quarters: number): number | null {
  if (history.length <= quarters) return null;
  const last = history[history.length - 1];
  const then = history[history.length - 1 - quarters];
  return percentChange(then.pricePerSqm, last.pricePerSqm);
}

/** Year-on-year (4 quarters back) and five-year (20 quarters back) growth. */
export function historyGrowth(history: QuarterlyPricePoint[]): { yoy: number | null; fiveYear: number | null } {
  return { yoy: changeOverQuarters(history, 4), fiveYear: changeOverQuarters(history, 20) };
}

export function chartGeometry(history: QuarterlyPricePoint[]): ChartGeometry | null {
  if (history.length === 0) return null;
  const prices = history.map((h) => h.pricePerSqm);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const step = history.length > 1 ? PLOT_WIDTH / (history.length - 1) : 0;

  const points = history.map((point, i) => ({
    x: CHART_PADDING.left + i * step,
    y: CHART_PADDING.top + PLOT_HEIGHT - ((point.pricePerSqm - min) / range) * PLOT_HEIGHT,
    point,
  }));

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${PLOT_BOTTOM} L ${points[0].x} ${PLOT_BOTTOM} Z`;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((f) => ({
    y: CHART_PADDING.top + PLOT_HEIGHT - f * PLOT_HEIGHT,
    value: Math.round(min + (max - min) * f),
  }));

  const xTickStep = Math.max(1, Math.floor(points.length / 6));
  const xTicks = points.filter((_, i) => i % xTickStep === 0 || i === points.length - 1);

  return { min, max, points, linePath, areaPath, yTicks, xTicks };
}

/** Index of the point closest to an x position in chart units. */
export function closestPointIndex(points: PlottedPoint[], x: number): number {
  let closest = 0;
  let best = Infinity;
  points.forEach((p, i) => {
    const d = Math.abs(p.x - x);
    if (d < best) {
      best = d;
      closest = i;
    }
  });
  return closest;
}

/**
 * The official (BIS) latest price and year-on-year change. Quarters recorded
 * by BalkanEstate are left out, so our own figures are never labelled BIS.
 */
export function officialPriceSummary(
  dataSource: 'bis' | 'estimated' | undefined,
  history: QuarterlyPricePoint[] | undefined,
): { latestPrice: number | null; yoy: number | null } {
  if (dataSource !== 'bis' || !history) return { latestPrice: null, yoy: null };
  const official = history.filter((p) => !p.recorded);
  const last = official[official.length - 1];
  if (!last) return { latestPrice: null, yoy: null };
  return { latestPrice: last.pricePerSqm, yoy: changeOverQuarters(official, 4) };
}
