/**
 * Recorded quarterly price history per city.
 *
 * - `recordCityPriceSample` is called by the city market refresh for every
 *   city it updated, adding that reading to the city's current quarter.
 * - `backfillCityPriceQuartersFromSnapshots` seeds past quarters once from the
 *   digest snapshots we already keep (up to two years).
 * - `getRecordedQuarters` feeds the city price history chart.
 */

import CityPriceQuarter from '../infrastructure/models/CityPriceQuarter';
import CityMarketSnapshot from '../infrastructure/models/CityMarketSnapshot';
import { apiLogger } from '../../../infrastructure/logging/logger';
import {
  PriceBasis,
  QuarterSample,
  isQuarterComplete,
  mergeSample,
  quarterOf,
  summarizeSamples,
} from '../domain/cityPriceQuarters';
import type { RecordedQuarter } from '../domain/mergeCityPriceHistory';

export interface CityPriceSampleInput {
  city: string;
  country: string;
  countryCode: string;
  pricePerSqm: number;
  rentalYield?: number;
  basis: PriceBasis;
  source?: string;
  sampledAt?: Date;
}

export type RecordSampleResult = 'recorded' | 'skipped';

const DUPLICATE_KEY = 11000;

async function writeSample(input: CityPriceSampleInput, sampledAt: Date): Promise<RecordSampleResult> {
  const { year, quarter, period } = quarterOf(sampledAt);
  const filter = { city: input.city, country: input.country, year, quarter };

  const existing = await CityPriceQuarter.findOne(filter).lean();
  const sample: QuarterSample = {
    pricePerSqm: input.pricePerSqm,
    basis: input.basis,
    sampledAt,
    ...(typeof input.rentalYield === 'number' ? { rentalYield: input.rentalYield } : {}),
    ...(input.source ? { source: input.source } : {}),
  };
  const merged = mergeSample((existing?.samples ?? []) as QuarterSample[], sample);
  if (merged.ok === false) return 'skipped';
  const samples = merged.value;

  await CityPriceQuarter.findOneAndUpdate(
    filter,
    { $set: { countryCode: input.countryCode, period, samples, ...summarizeSamples(samples) } },
    { upsert: true, runValidators: true },
  );
  return 'recorded';
}

/**
 * Add one price reading to the city's quarter. Never throws: a failure here
 * must not fail the market refresh that called it.
 */
export async function recordCityPriceSample(input: CityPriceSampleInput): Promise<RecordSampleResult> {
  const sampledAt = input.sampledAt ?? new Date();
  try {
    return await writeSample(input, sampledAt);
  } catch (error) {
    // Two writers creating the same quarter at once: the second retries as an update.
    if ((error as { code?: number }).code === DUPLICATE_KEY) {
      try {
        return await writeSample(input, sampledAt);
      } catch (retryError) {
        apiLogger.warn(`Quarter price sample retry failed for ${input.city}, ${input.country}`, retryError);
        return 'skipped';
      }
    }
    apiLogger.warn(`Could not record quarter price for ${input.city}, ${input.country}`, error);
    return 'skipped';
  }
}

/** Recorded quarters for a city, oldest first. */
export async function getRecordedQuarters(
  city: string,
  country: string,
  now: Date = new Date(),
): Promise<RecordedQuarter[]> {
  const rows = await CityPriceQuarter.find({ city, country })
    .select('year quarter period avgPricePerSqm sampleCount')
    .sort({ year: 1, quarter: 1 })
    .lean();

  return rows.map((r) => ({
    year: r.year,
    quarter: r.quarter,
    period: r.period,
    avgPricePerSqm: r.avgPricePerSqm,
    sampleCount: r.sampleCount,
    complete: isQuarterComplete(r.year, r.quarter, now),
  }));
}

/**
 * Seed past quarters from the digest snapshots. Idempotent (one reading per
 * city per day), so running it again changes nothing.
 */
export async function backfillCityPriceQuartersFromSnapshots(): Promise<{ recorded: number; skipped: number }> {
  let recorded = 0;
  let skipped = 0;
  const cursor = CityMarketSnapshot.find({})
    .select('city country countryCode avgPricePerSqm rentalYield officialSourceName capturedAt')
    .sort({ capturedAt: 1 })
    .lean()
    .cursor();

  for await (const snap of cursor) {
    const result = await recordCityPriceSample({
      city: snap.city,
      country: snap.country,
      countryCode: snap.countryCode,
      pricePerSqm: snap.avgPricePerSqm,
      rentalYield: snap.rentalYield,
      basis: 'unknown',
      source: snap.officialSourceName,
      sampledAt: new Date(snap.capturedAt),
    });
    if (result === 'recorded') recorded++;
    else skipped++;
  }
  return { recorded, skipped };
}

/** Run the backfill only on a deployment that has no recorded quarters yet. */
export async function backfillCityPriceQuartersIfEmpty(): Promise<void> {
  const hasAny = await CityPriceQuarter.exists({});
  if (hasAny) return;
  const { recorded, skipped } = await backfillCityPriceQuartersFromSnapshots();
  apiLogger.info(`📈 City price quarters backfilled from snapshots: ${recorded} recorded, ${skipped} skipped`);
}
