/**
 * Recorded quarterly city price history
 *
 * Covers the quarter maths, how readings merge into a quarter, the stored
 * history (record + backfill), and how recorded quarters replace the
 * estimated ones in the history endpoint.
 */

import request from 'supertest';
import express from 'express';
import axios from 'axios';
import CityPriceQuarter from '../modules/market/infrastructure/models/CityPriceQuarter';
import CityMarketSnapshot from '../modules/market/infrastructure/models/CityMarketSnapshot';
import CityMarketData from '../modules/market/infrastructure/models/CityMarketData';
import { isValidPlaceName } from '../shared/utils/validateParams';
import {
  QuarterSample,
  isQuarterComplete,
  mergeSample,
  quarterOf,
  summarizeSamples,
} from '../modules/market/domain/cityPriceQuarters';
import { mergeCityPriceHistory, QuarterlyPricePoint } from '../modules/market/domain/mergeCityPriceHistory';
import {
  backfillCityPriceQuartersFromSnapshots,
  backfillCityPriceQuartersIfEmpty,
  getRecordedQuarters,
  recordCityPriceSample,
} from '../modules/market/application/cityPriceQuarterService';
import { getCityHistoryController } from '../modules/market/presentation/cityMarketDataController';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

const sample = (pricePerSqm: number, iso: string, extra: Partial<QuarterSample> = {}): QuarterSample => ({
  pricePerSqm,
  basis: 'live',
  sampledAt: new Date(iso),
  ...extra,
});

const tirana = { city: 'Tirana', country: 'Albania', countryCode: 'AL' };

describe('quarter maths', () => {
  it('maps dates to UTC calendar quarters', () => {
    expect(quarterOf(new Date('2026-01-01T00:00:00Z'))).toEqual({ year: 2026, quarter: 1, period: '2026-Q1' });
    expect(quarterOf(new Date('2026-06-30T23:59:59Z')).period).toBe('2026-Q2');
    expect(quarterOf(new Date('2026-12-15T02:00:00Z')).period).toBe('2026-Q4');
  });

  it('treats a quarter as complete only once the next one has started', () => {
    expect(isQuarterComplete(2026, 3, new Date('2026-09-30T23:59:59Z'))).toBe(false);
    expect(isQuarterComplete(2026, 3, new Date('2026-10-01T00:00:00Z'))).toBe(true);
    expect(isQuarterComplete(2026, 4, new Date('2027-01-01T00:00:00Z'))).toBe(true);
  });
});

describe('mergeSample', () => {
  it('adds readings in time order', () => {
    const merged = mergeSample([sample(2000, '2026-10-15T01:00:00Z')], sample(1900, '2026-10-01T01:00:00Z'));
    expect(merged.ok && merged.value.map((s) => s.pricePerSqm)).toEqual([1900, 2000]);
  });

  it('keeps one reading per day, the later one', () => {
    const morning = sample(2000, '2026-10-01T01:00:00Z');
    const evening = sample(2100, '2026-10-01T18:00:00Z');
    const later = mergeSample([morning], evening);
    expect(later.ok && later.value.map((s) => s.pricePerSqm)).toEqual([2100]);
    expect(mergeSample([evening], morning)).toEqual({ ok: false, error: 'unchanged' });
    expect(mergeSample([evening], evening)).toEqual({ ok: false, error: 'unchanged' });
  });

  it('rejects corrupt prices and readings from another quarter', () => {
    const invalid = { ok: false, error: 'invalid' };
    expect(mergeSample([], sample(0, '2026-10-01T01:00:00Z'))).toEqual(invalid);
    expect(mergeSample([], sample(Number.NaN, '2026-10-01T01:00:00Z'))).toEqual(invalid);
    expect(mergeSample([], sample(999_999, '2026-10-01T01:00:00Z'))).toEqual(invalid);
    expect(mergeSample([], sample(2000, '2026-10-01T01:00:00Z', { rentalYield: -1 }))).toEqual(invalid);
    expect(mergeSample([sample(2000, '2026-10-01T01:00:00Z')], sample(2000, '2026-07-01T01:00:00Z'))).toEqual({
      ok: false,
      error: 'other-quarter',
    });
  });
});

describe('summarizeSamples', () => {
  it('derives average, median, range, closing price and yield', () => {
    const summary = summarizeSamples([
      sample(2000, '2026-10-01T01:00:00Z', { rentalYield: 5 }),
      sample(2300, '2026-11-15T01:00:00Z'),
      sample(2100, '2026-10-15T01:00:00Z', { rentalYield: 6 }),
    ]);
    expect(summary).toMatchObject({
      avgPricePerSqm: 2133,
      medianPricePerSqm: 2100,
      minPricePerSqm: 2000,
      maxPricePerSqm: 2300,
      closingPricePerSqm: 2300,
      avgRentalYield: 5.5,
      sampleCount: 3,
    });
    expect(summary.firstSampledAt.toISOString()).toBe('2026-10-01T01:00:00.000Z');
    expect(summary.lastSampledAt.toISOString()).toBe('2026-11-15T01:00:00.000Z');
  });

  it('reports no yield rather than zero when none was read', () => {
    expect(summarizeSamples([sample(2000, '2026-10-01T01:00:00Z')]).avgRentalYield).toBeNull();
  });
});

describe('mergeCityPriceHistory', () => {
  const est = (period: string, price: number): QuarterlyPricePoint => {
    const [y, q] = period.split('-Q').map(Number);
    return { period, year: y, quarter: q, pricePerSqm: price, indexValue: price / 10, recorded: false };
  };
  const estimated = [est('2026-Q1', 1000), est('2026-Q2', 1100), est('2026-Q3', 1200)];

  it('returns the estimated series untouched when nothing is recorded', () => {
    expect(mergeCityPriceHistory(estimated, [])).toEqual(estimated);
  });

  it('replaces recorded quarters and rescales the estimate to meet them', () => {
    const merged = mergeCityPriceHistory(estimated, [
      { year: 2026, quarter: 2, period: '2026-Q2', avgPricePerSqm: 2200, sampleCount: 6, complete: true },
      { year: 2026, quarter: 4, period: '2026-Q4', avgPricePerSqm: 2500, sampleCount: 2, complete: false },
    ]);
    expect(merged.map((p) => [p.period, p.pricePerSqm, p.recorded])).toEqual([
      ['2026-Q1', 2000, false],
      ['2026-Q2', 2200, true],
      ['2026-Q3', 2400, false],
      ['2026-Q4', 2500, true],
    ]);
    expect(merged[1]).toMatchObject({ sampleCount: 6, complete: true, indexValue: 110 });
  });

  it('keeps only the newest quarters', () => {
    const merged = mergeCityPriceHistory(estimated, [
      { year: 2026, quarter: 4, period: '2026-Q4', avgPricePerSqm: 1300, sampleCount: 1, complete: false },
    ], 2);
    expect(merged.map((p) => p.period)).toEqual(['2026-Q3', '2026-Q4']);
  });
});

describe('cityPriceQuarterService', () => {
  it('builds a quarter from refresh readings and ignores same-day repeats', async () => {
    await recordCityPriceSample({ ...tirana, pricePerSqm: 2400, rentalYield: 5, basis: 'live', sampledAt: new Date('2026-10-01T01:00:00Z') });
    await recordCityPriceSample({ ...tirana, pricePerSqm: 2600, basis: 'research', sampledAt: new Date('2026-10-15T01:00:00Z') });
    expect(
      await recordCityPriceSample({ ...tirana, pricePerSqm: 2600, basis: 'research', sampledAt: new Date('2026-10-15T01:00:00Z') }),
    ).toBe('skipped');

    const rows = await CityPriceQuarter.find({}).lean();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ period: '2026-Q4', avgPricePerSqm: 2500, sampleCount: 2, avgRentalYield: 5 });
    expect(rows[0].samples.map((s) => s.basis)).toEqual(['live', 'research']);
  });

  it('never throws on a corrupt reading', async () => {
    await expect(recordCityPriceSample({ ...tirana, pricePerSqm: -5, basis: 'live' })).resolves.toBe('skipped');
    expect(await CityPriceQuarter.countDocuments()).toBe(0);
  });

  it('lists recorded quarters oldest first, marking the running one incomplete', async () => {
    await recordCityPriceSample({ ...tirana, pricePerSqm: 2500, basis: 'live', sampledAt: new Date('2026-10-01T01:00:00Z') });
    await recordCityPriceSample({ ...tirana, pricePerSqm: 2300, basis: 'live', sampledAt: new Date('2026-07-01T01:00:00Z') });
    const quarters = await getRecordedQuarters('Tirana', 'Albania', new Date('2026-12-10T00:00:00Z'));
    expect(quarters.map((q) => [q.period, q.complete])).toEqual([['2026-Q3', true], ['2026-Q4', false]]);
  });

  it('backfills from snapshots once and is idempotent', async () => {
    const snapshot = (price: number, iso: string) => ({
      ...tirana, avgPricePerSqm: price, medianPrice: 1, priceGrowthYoY: 0, priceGrowthMoM: 0,
      rentalYield: 5, demandScore: 50, investmentScore: 50, marketTrend: 'stable', averageDaysOnMarket: 0,
      listingsCount: 0, fingerprint: iso, capturedAt: new Date(iso),
    });
    await CityMarketSnapshot.create([
      snapshot(2000, '2025-11-01T02:00:00Z'),
      snapshot(2200, '2025-12-15T02:00:00Z'),
      snapshot(2300, '2026-01-01T02:00:00Z'),
    ]);

    await backfillCityPriceQuartersIfEmpty();
    expect(await backfillCityPriceQuartersFromSnapshots()).toEqual({ recorded: 0, skipped: 3 });

    const rows = await CityPriceQuarter.find({}).sort({ year: 1, quarter: 1 }).lean();
    expect(rows.map((r) => [r.period, r.avgPricePerSqm, r.sampleCount])).toEqual([
      ['2025-Q4', 2100, 2],
      ['2026-Q1', 2300, 1],
    ]);
    expect(rows[0].samples[0].basis).toBe('unknown');
  });
});

describe('isValidPlaceName', () => {
  it('accepts real city and country names in any script', () => {
    for (const name of ['Tirana', 'Herceg Novi', 'Bosnia and Herzegovina', 'Shkodër', 'Београд', 'Αθήνα', "Sveti Stefan", 'Cluj-Napoca']) {
      expect(isValidPlaceName(name)).toBe(true);
    }
  });

  it('rejects empty, overlong and non-name input', () => {
    for (const name of ['', '   ', 'a'.repeat(81), '<script>', 'Tirana; DROP', '$where', '123', ' Tirana']) {
      expect(isValidPlaceName(name)).toBe(false);
    }
    expect(isValidPlaceName(undefined)).toBe(false);
  });
});

describe('GET /api/cities/history/:city/:country', () => {
  const app = express();
  app.get('/api/cities/history/:city/:country', getCityHistoryController);

  beforeEach(async () => {
    mockedAxios.get.mockRejectedValue(new Error('network disabled in tests'));
    await CityMarketData.create({
      ...tirana, avgPricePerSqm: 2400, medianPrice: 168000, priceGrowthYoY: 9, priceGrowthMoM: 0.7,
      averageDaysOnMarket: 38, listingsCount: 120, soldLastMonth: 8, demandScore: 82, rentalYield: 5.4,
      investmentScore: 78, topNeighborhoods: ['Blloku'], marketTrend: 'rising', highlights: ['Strong demand'],
      featured: true, displayOrder: 0,
    });
  });

  it('rejects a malformed city name', async () => {
    const res = await request(app).get(`/api/cities/history/${encodeURIComponent('<script>')}/Albania`).expect(400);
    expect(res.body).toEqual({ success: false, message: 'Invalid city' });
  });

  it('answers 404 for a city we do not track instead of inventing history', async () => {
    const res = await request(app).get('/api/cities/history/Atlantis/Albania').expect(404);
    expect(res.body.success).toBe(false);
  });

  it('never sends made-up transaction counts', async () => {
    const res = await request(app).get('/api/cities/history/Tirana/Albania').expect(200);
    expect(res.body.history.some((p: Record<string, unknown>) => 'transactionVolume' in p)).toBe(false);
  });

  it('marks recorded quarters and counts them', async () => {
    const thisQuarter = quarterOf(new Date());
    await recordCityPriceSample({ ...tirana, pricePerSqm: 2450, basis: 'live' });

    const res = await request(app).get('/api/cities/history/Tirana/Albania').expect(200);
    expect(res.body.recordedQuarters).toBe(1);
    expect(res.body.history).toHaveLength(32);
    const last = res.body.history[res.body.history.length - 1];
    expect(last).toMatchObject({ period: thisQuarter.period, pricePerSqm: 2450, recorded: true, complete: false });
    expect(res.body.history.filter((p: { recorded: boolean }) => !p.recorded)).toHaveLength(31);
  });

  it('still answers with the estimate when nothing is recorded', async () => {
    const res = await request(app).get('/api/cities/history/Tirana/Albania').expect(200);
    expect(res.body.recordedQuarters).toBe(0);
    expect(res.body.dataSource).toBe('estimated');
    expect(res.body.history.every((p: { recorded: boolean }) => p.recorded === false)).toBe(true);
  });
});
