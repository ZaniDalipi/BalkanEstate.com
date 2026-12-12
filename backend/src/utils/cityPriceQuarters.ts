/**
 * Pure helpers for the recorded quarterly city price history.
 *
 * Every city market refresh (1st and 15th of the month) yields one price
 * reading per city. Readings are grouped by calendar quarter (UTC) and the
 * quarter's figures are derived from them, so a quarter is never "guessed":
 * it holds exactly what the platform showed while that quarter ran.
 */

/** How a reading's price was obtained. */
export type PriceBasis = 'live' | 'research' | 'unknown';

export interface QuarterRef {
  year: number;
  quarter: number; // 1–4
  period: string; // "2026-Q4"
}

export interface QuarterSample {
  pricePerSqm: number;
  rentalYield?: number;
  basis: PriceBasis;
  source?: string;
  sampledAt: Date;
}

export interface QuarterSummary {
  avgPricePerSqm: number;
  medianPricePerSqm: number;
  minPricePerSqm: number;
  maxPricePerSqm: number;
  /** The last reading of the quarter — the price the quarter "closed" at. */
  closingPricePerSqm: number;
  avgRentalYield: number | null;
  sampleCount: number;
  firstSampledAt: Date;
  lastSampledAt: Date;
}

/** Plausible €/m² range; anything outside is a corrupt reading, not a market. */
const MIN_PRICE = 50;
const MAX_PRICE = 50_000;

export function periodLabel(year: number, quarter: number): string {
  return `${year}-Q${quarter}`;
}

export function quarterOf(date: Date): QuarterRef {
  const year = date.getUTCFullYear();
  const quarter = Math.floor(date.getUTCMonth() / 3) + 1;
  return { year, quarter, period: periodLabel(year, quarter) };
}

/** First instant after the quarter ends (start of the next quarter, UTC). */
export function quarterEnd(year: number, quarter: number): Date {
  return new Date(Date.UTC(year, quarter * 3, 1));
}

export function isQuarterComplete(year: number, quarter: number, now: Date = new Date()): boolean {
  return now.getTime() >= quarterEnd(year, quarter).getTime();
}

export function isValidSample(sample: QuarterSample): boolean {
  const { pricePerSqm, rentalYield, sampledAt } = sample;
  if (!Number.isFinite(pricePerSqm) || pricePerSqm < MIN_PRICE || pricePerSqm > MAX_PRICE) return false;
  if (rentalYield !== undefined && (!Number.isFinite(rentalYield) || rentalYield < 0 || rentalYield > 50)) {
    return false;
  }
  return sampledAt instanceof Date && Number.isFinite(sampledAt.getTime());
}

const utcDay = (d: Date): string => d.toISOString().slice(0, 10);

export type MergeSampleError = 'invalid' | 'other-quarter' | 'unchanged';
export type MergeSampleResult = { ok: true; value: QuarterSample[] } | { ok: false; error: MergeSampleError };

/**
 * Add a reading to a quarter's readings.
 *
 * At most one reading per UTC day is kept (the later one wins), so a manual
 * re-run of the refresh — or re-running the snapshot backfill — never
 * over-weights a day. Fails when the reading is invalid, belongs to another
 * quarter than the existing readings, or changes nothing.
 */
export function mergeSample(existing: QuarterSample[], sample: QuarterSample): MergeSampleResult {
  if (!isValidSample(sample)) return { ok: false, error: 'invalid' };
  if (existing.length > 0 && quarterOf(existing[0].sampledAt).period !== quarterOf(sample.sampledAt).period) {
    return { ok: false, error: 'other-quarter' };
  }

  const day = utcDay(sample.sampledAt);
  const sameDay = existing.find((s) => utcDay(s.sampledAt) === day);
  if (sameDay && sameDay.sampledAt.getTime() >= sample.sampledAt.getTime()) return { ok: false, error: 'unchanged' };

  const value = [...existing.filter((s) => s !== sameDay), sample].sort(
    (a, b) => a.sampledAt.getTime() - b.sampledAt.getTime(),
  );
  return { ok: true, value };
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

/** Derive a quarter's figures from its readings. Expects at least one reading. */
export function summarizeSamples(samples: QuarterSample[]): QuarterSummary {
  if (samples.length === 0) throw new Error('summarizeSamples needs at least one reading');
  const ordered = [...samples].sort((a, b) => a.sampledAt.getTime() - b.sampledAt.getTime());
  const prices = ordered.map((s) => s.pricePerSqm);
  const yields = ordered
    .map((s) => s.rentalYield)
    .filter((y): y is number => typeof y === 'number' && Number.isFinite(y));

  return {
    avgPricePerSqm: Math.round(prices.reduce((sum, p) => sum + p, 0) / prices.length),
    medianPricePerSqm: Math.round(median(prices)),
    minPricePerSqm: Math.round(Math.min(...prices)),
    maxPricePerSqm: Math.round(Math.max(...prices)),
    closingPricePerSqm: Math.round(prices[prices.length - 1]),
    avgRentalYield:
      yields.length > 0
        ? Math.round((yields.reduce((sum, y) => sum + y, 0) / yields.length) * 100) / 100
        : null,
    sampleCount: ordered.length,
    firstSampledAt: ordered[0].sampledAt,
    lastSampledAt: ordered[ordered.length - 1].sampledAt,
  };
}
