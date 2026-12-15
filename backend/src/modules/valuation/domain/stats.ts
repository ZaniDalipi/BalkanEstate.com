/** Robust, weighted statistics. Pure; inputs are never mutated. */

export interface Weighted {
  value: number;
  weight: number;
}

const usable = (items: readonly Weighted[]): Weighted[] =>
  items
    .filter((i) => Number.isFinite(i.value) && Number.isFinite(i.weight) && i.weight > 0)
    .sort((a, b) => a.value - b.value);

/**
 * Weighted quantile with linear interpolation between the cumulative-weight
 * midpoints of each sample (the weighted analogue of the Hazen definition).
 * Returns null for an empty input.
 */
export function weightedQuantile(items: readonly Weighted[], q: number): number | null {
  const sorted = usable(items);
  if (sorted.length === 0) return null;
  if (sorted.length === 1) return sorted[0].value;
  const total = sorted.reduce((s, i) => s + i.weight, 0);
  let cumulative = 0;
  const points = sorted.map((i) => {
    const mid = (cumulative + i.weight / 2) / total;
    cumulative += i.weight;
    return { p: mid, v: i.value };
  });
  if (q <= points[0].p) return points[0].v;
  const last = points[points.length - 1];
  if (q >= last.p) return last.v;
  for (let k = 1; k < points.length; k += 1) {
    const hi = points[k];
    if (q <= hi.p) {
      const lo = points[k - 1];
      const t = (q - lo.p) / (hi.p - lo.p);
      return lo.v + t * (hi.v - lo.v);
    }
  }
  return last.v;
}

export const weightedMedian = (items: readonly Weighted[]): number | null => weightedQuantile(items, 0.5);

export function median(values: readonly number[]): number | null {
  return weightedMedian(values.map((value) => ({ value, weight: 1 })));
}

/** Median absolute deviation (unscaled). */
export function mad(values: readonly number[]): number | null {
  const m = median(values);
  if (m === null) return null;
  return median(values.map((v) => Math.abs(v - m)));
}

/** Kish effective sample size: (Σw)² / Σw². */
export function effectiveSampleSize(weights: readonly number[]): number {
  const w = weights.filter((x) => Number.isFinite(x) && x > 0);
  const sum = w.reduce((s, x) => s + x, 0);
  const sumSq = w.reduce((s, x) => s + x * x, 0);
  return sumSq === 0 ? 0 : (sum * sum) / sumSq;
}

/** Robust z-score on a log scale, using MAD scaled to σ (×1.4826), floored at
 * 0.12 so a very uniform sample does not brand a normal premium as an error. */
export function robustLogZ(value: number, centre: number, logMad: number): number {
  if (!(value > 0) || !(centre > 0)) return Number.POSITIVE_INFINITY;
  const scale = Math.max(logMad * 1.4826, 0.12);
  return (Math.log(value) - Math.log(centre)) / scale;
}
