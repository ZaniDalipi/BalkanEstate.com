/**
 * Backtesting: how wrong is a model against verified sales it has not seen?
 *
 * Only verified transactions are ground truth; asking prices never are. Each
 * test sale is valued with evidence strictly older than its transaction date
 * and never with another record of the same property, so neither the future
 * nor the subject leaks into its own estimate.
 */

import { median } from './stats';

export interface BacktestCase {
  propertyKey: string;
  actualEur: number;
  /** Null when the model declined to estimate. */
  predictedEur: number | null;
  lowEur: number | null;
  highEur: number | null;
  status: string;
  segments: Record<string, string>;
}

export interface Metrics {
  n: number;
  available: number;
  availability: number;
  insufficientRate: number;
  medianAbsPctError: number | null;
  meanAbsErrorEur: number | null;
  medianSignedPctError: number | null;
  within5: number | null;
  within10: number | null;
  within15: number | null;
  within20: number | null;
  intervalCoverage: number | null;
}

const share = (xs: boolean[]): number | null => (xs.length === 0 ? null : xs.filter(Boolean).length / xs.length);
const r4 = (x: number | null) => (x === null ? null : Math.round(x * 10_000) / 10_000);

export function computeMetrics(cases: readonly BacktestCase[]): Metrics {
  const est = cases.filter((c) => c.predictedEur !== null && c.actualEur > 0);
  const pct = est.map((c) => (c.predictedEur! - c.actualEur) / c.actualEur);
  const abs = pct.map(Math.abs);
  const ranged = cases.filter((c) => c.lowEur !== null && c.highEur !== null);
  return {
    n: cases.length,
    available: est.length,
    availability: cases.length ? est.length / cases.length : 0,
    insufficientRate: cases.length ? cases.filter((c) => c.status === 'INSUFFICIENT_DATA').length / cases.length : 0,
    medianAbsPctError: r4(median(abs)),
    meanAbsErrorEur: est.length ? Math.round(est.reduce((s, c) => s + Math.abs(c.predictedEur! - c.actualEur), 0) / est.length) : null,
    medianSignedPctError: r4(median(pct)),
    within5: r4(share(abs.map((a) => a <= 0.05))),
    within10: r4(share(abs.map((a) => a <= 0.1))),
    within15: r4(share(abs.map((a) => a <= 0.15))),
    within20: r4(share(abs.map((a) => a <= 0.2))),
    intervalCoverage: r4(share(ranged.map((c) => c.actualEur >= c.lowEur! && c.actualEur <= c.highEur!))),
  };
}

/** Metrics per value of a segment key (country, city, type, price band…), skipping tiny groups. */
export function breakdown(cases: readonly BacktestCase[], key: string, minGroup = 5): Record<string, Metrics> {
  const groups = new Map<string, BacktestCase[]>();
  for (const c of cases) {
    const g = c.segments[key] ?? 'unknown';
    groups.set(g, [...(groups.get(g) ?? []), c]);
  }
  const out: Record<string, Metrics> = {};
  for (const [g, cs] of groups) if (cs.length >= minGroup) out[g] = computeMetrics(cs);
  return out;
}

export const priceBand = (eur: number): string =>
  eur < 50_000 ? '<50k' : eur < 100_000 ? '50-100k' : eur < 200_000 ? '100-200k' : eur < 400_000 ? '200-400k' : '400k+';

/** One record per property (the latest sale), so a flipped flat is not counted twice. */
export function dedupeByProperty<T extends { propertyKey: string; date: Date }>(items: readonly T[]): T[] {
  const latest = new Map<string, T>();
  for (const it of items) {
    const prev = latest.get(it.propertyKey);
    if (!prev || it.date > prev.date) latest.set(it.propertyKey, it);
  }
  return [...latest.values()];
}

/** Evidence usable to value a test sale: strictly earlier, never the same property. */
export function leakFreeEvidence<T extends { propertyKey: string; date: Date }>(pool: readonly T[], test: { propertyKey: string; date: Date }): T[] {
  return pool.filter((p) => p.date < test.date && p.propertyKey !== test.propertyKey);
}

/** Time-based split at a cutoff; test cases are those on or after it. */
export function timeSplit<T extends { date: Date }>(items: readonly T[], cutoff: Date): { train: T[]; test: T[] } {
  return { train: items.filter((i) => i.date < cutoff), test: items.filter((i) => i.date >= cutoff) };
}
