/**
 * Combine the recorded quarterly prices with the estimated series
 * (BIS index or synthetic curve scaled to the city's price).
 *
 * Recorded quarters always win. The estimated curve is rescaled so it meets
 * the earliest recorded quarter, which keeps the line continuous instead of
 * jumping where real history begins.
 */

export interface QuarterlyPricePoint {
  period: string;
  year: number;
  quarter: number;
  pricePerSqm: number;
  indexValue: number;
  transactionVolume?: number;
  /** True when the price was recorded by our own refreshes during that quarter. */
  recorded: boolean;
  /** Number of readings behind a recorded quarter. */
  sampleCount?: number;
  /** False while a recorded quarter is still running. */
  complete?: boolean;
}

export interface RecordedQuarter {
  year: number;
  quarter: number;
  period: string;
  avgPricePerSqm: number;
  sampleCount: number;
  complete: boolean;
}

const byPeriod = (a: { year: number; quarter: number }, b: { year: number; quarter: number }) =>
  a.year - b.year || a.quarter - b.quarter;

const round2 = (n: number) => Math.round(n * 100) / 100;

export function mergeCityPriceHistory(
  estimated: QuarterlyPricePoint[],
  recorded: RecordedQuarter[],
  maxPoints = 32,
): QuarterlyPricePoint[] {
  const usable = recorded.filter((r) => Number.isFinite(r.avgPricePerSqm) && r.avgPricePerSqm > 0);
  if (usable.length === 0) return estimated.slice(-maxPoints);

  const recordedSorted = [...usable].sort(byPeriod);
  const firstRecorded = recordedSorted[0];
  const anchor = estimated.find((e) => e.period === firstRecorded.period);
  const factor = anchor && anchor.pricePerSqm > 0 ? firstRecorded.avgPricePerSqm / anchor.pricePerSqm : 1;

  // indexValue / price is constant along the estimated series, so recorded
  // quarters get an index on the same scale.
  const ref = estimated.find((e) => e.pricePerSqm > 0);
  const indexPerEuro = ref ? ref.indexValue / ref.pricePerSqm / factor : 0;

  const recordedPeriods = new Set(recordedSorted.map((r) => r.period));
  const estimatedPoints: QuarterlyPricePoint[] = estimated
    .filter((e) => !recordedPeriods.has(e.period))
    .map((e) => ({ ...e, pricePerSqm: Math.round(e.pricePerSqm * factor), recorded: false }));

  const recordedPoints: QuarterlyPricePoint[] = recordedSorted.map((r) => ({
    period: r.period,
    year: r.year,
    quarter: r.quarter,
    pricePerSqm: Math.round(r.avgPricePerSqm),
    indexValue: indexPerEuro > 0 ? round2(r.avgPricePerSqm * indexPerEuro) : 100,
    recorded: true,
    sampleCount: r.sampleCount,
    complete: r.complete,
  }));

  return [...estimatedPoints, ...recordedPoints].sort(byPeriod).slice(-maxPoints);
}
