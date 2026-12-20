/** How a result is presented: which figure is honest to show, and how it is labelled. */

import type { ValuationStatus, ValuationV2 } from './valuationV2Types';

export const hasPointEstimate = (v: ValuationV2): boolean => v.estimate !== null && v.estimate.value !== null;
export const hasRange = (v: ValuationV2): boolean => v.estimate !== null;
export const isNoEstimate = (s: ValuationStatus) => s === 'INSUFFICIENT_DATA' || s === 'UNSUPPORTED_PROPERTY_TYPE';

export const QUALITY_TONE: Record<string, string> = {
  strong: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  moderate: 'bg-sky-50 text-sky-800 ring-sky-200',
  limited: 'bg-amber-50 text-amber-800 ring-amber-200',
  insufficient: 'bg-slate-100 text-slate-700 ring-slate-200',
};

/** Distance rounded for display: comparables are approximate by design. */
export function approxDistance(m: number | null): string | null {
  if (m === null) return null;
  return m < 1000 ? `~${Math.max(50, Math.round(m / 50) * 50)} m` : `~${(m / 1000).toFixed(1)} km`;
}

/** Where the point estimate sits inside its range, 0..1 (0.5 when the range is empty). */
export function rangePosition(value: number, low: number, high: number): number {
  if (!(high > low)) return 0.5;
  return Math.min(1, Math.max(0, (value - low) / (high - low)));
}

const QUALITY_STEPS: Record<string, number> = { insufficient: 0, limited: 1, moderate: 2, strong: 3 };
/** How many of the three evidence bars light up. */
export const qualityLevel = (q: string): number => QUALITY_STEPS[q] ?? 0;
