/**
 * Price history chart maths
 *
 * Growth figures must mean what their labels say (one year = 4 quarters,
 * five years = 20), and the "official BIS" figures must never include the
 * quarters BalkanEstate recorded itself.
 */

import { describe, it, expect } from 'vitest';
import {
  CHART_PADDING,
  CHART_WIDTH,
  chartGeometry,
  changeOverQuarters,
  closestPointIndex,
  historyGrowth,
  officialPriceSummary,
  percentChange,
} from '../features/cities/domain/priceHistoryChart';
import type { QuarterlyPricePoint } from '../shared/types/cityInsights.types';

/** `n` consecutive quarters ending 2026-Q4, price rising by `step` each quarter. */
const series = (n: number, start = 1000, step = 10): QuarterlyPricePoint[] =>
  Array.from({ length: n }, (_, i) => {
    const absolute = 2026 * 4 + 3 - (n - 1 - i); // quarters since year 0, zero-based
    const year = Math.floor(absolute / 4);
    const quarter = (absolute % 4) + 1;
    return { period: `${year}-Q${quarter}`, year, quarter, pricePerSqm: start + i * step, indexValue: 100, recorded: false };
  });

describe('percentChange', () => {
  it('rounds to one decimal and refuses a missing or zero baseline', () => {
    expect(percentChange(1000, 1105)).toBe(10.5);
    expect(percentChange(0, 1000)).toBeNull();
    expect(percentChange(undefined, 1000)).toBeNull();
  });
});

describe('growth', () => {
  it('measures one year as 4 quarters and five years as 20', () => {
    const h = series(32, 1000, 10); // last = 1310
    expect(changeOverQuarters(h, 4)).toBe(percentChange(1270, 1310));
    expect(historyGrowth(h)).toEqual({ yoy: percentChange(1270, 1310), fiveYear: percentChange(1110, 1310) });
  });

  it('reports no figure when the history is too short', () => {
    expect(historyGrowth(series(4))).toEqual({ yoy: null, fiveYear: null });
    expect(historyGrowth(series(8)).fiveYear).toBeNull();
  });
});

describe('chartGeometry', () => {
  it('spans the plot width and handles an empty or single-point history', () => {
    const g = chartGeometry(series(5));
    expect(g?.points[0].x).toBe(CHART_PADDING.left);
    expect(g?.points[4].x).toBe(CHART_WIDTH - CHART_PADDING.right);
    expect(g?.xTicks[g.xTicks.length - 1]).toBe(g?.points[4]);
    expect(chartGeometry([])).toBeNull();
    expect(chartGeometry(series(1))?.points).toHaveLength(1);
  });

  it('finds the closest point to a position', () => {
    const g = chartGeometry(series(5))!;
    expect(closestPointIndex(g.points, 0)).toBe(0);
    expect(closestPointIndex(g.points, CHART_WIDTH)).toBe(4);
  });
});

describe('officialPriceSummary', () => {
  it('leaves recorded quarters out of the BIS figures', () => {
    const h = series(8, 1000, 10); // estimated: 1000 … 1070
    const withRecorded = [...h.slice(0, 7), { ...h[7], pricePerSqm: 5000, recorded: true }];
    expect(officialPriceSummary('bis', withRecorded)).toEqual({ latestPrice: 1060, yoy: percentChange(1020, 1060) });
  });

  it('gives nothing when the history is not from BIS', () => {
    expect(officialPriceSummary('estimated', series(8))).toEqual({ latestPrice: null, yoy: null });
    expect(officialPriceSummary(undefined, undefined)).toEqual({ latestPrice: null, yoy: null });
  });
});
