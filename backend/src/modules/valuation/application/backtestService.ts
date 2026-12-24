/**
 * Backtest V2 (and a local-median benchmark) against verified sales only.
 * With too few verified sales there is nothing honest to measure: the report
 * then says accuracy is unverified instead of publishing numbers.
 */

import { DEFAULT_ENGINE_CONFIG } from '../domain/config';
import { breakdown, computeMetrics, dedupeByProperty, leakFreeEvidence, priceBand, timeSplit, type BacktestCase } from '../domain/backtest';
import { priceEur, type EvidenceRecord } from '../domain/evidence';
import { methodologyFor, type SubjectType } from '../domain/methodology';
import { CITIES, type CountryCode } from '../../../shared/places/places';
import { median } from '../domain/stats';
import { runValuation } from '../domain/valuationEngine';
import { transactionToEvidence, type TransactionDoc } from '../infrastructure/evidenceMapping';
import BacktestReport from '../infrastructure/models/BacktestReport';
import MarketTransaction from '../infrastructure/models/MarketTransaction';

const MIN_VERIFIED = 30;
const subjectTypeOf = (t: string): SubjectType => (t === 'land' ? 'residential-land' : (t as SubjectType));

export async function runBacktest(now = new Date()) {
  const docs = await MarketTransaction.find({ status: 'verified', anonymizedUsePermitted: true }).lean<(TransactionDoc & { countryCode: string })[]>();
  const items = docs.map((d) => ({ doc: d, ev: transactionToEvidence(d, d.countryCode as CountryCode), propertyKey: d.propertyKey, date: d.transactionDate }));
  const unique = dedupeByProperty(items);
  if (unique.length < MIN_VERIFIED) {
    return BacktestReport.create({
      modelVersion: DEFAULT_ENGINE_CONFIG.modelVersion, ranAt: now, sampleSize: unique.length, verified: false,
      note: `Only ${unique.length} verified sales are available (at least ${MIN_VERIFIED} needed). Transaction accuracy remains unverified.`,
    });
  }
  const sorted = [...unique].sort((a, b) => a.date.getTime() - b.date.getTime());
  const cutoff = sorted[Math.floor(sorted.length * 0.8)].date;
  const { test } = timeSplit(sorted, cutoff);

  const v2: BacktestCase[] = [];
  const bench: BacktestCase[] = [];
  for (const t of test) {
    const actual = priceEur(t.ev);
    if (actual === null) continue;
    const pool = leakFreeEvidence(items, t).map((p) => p.ev);
    const s = t.doc;
    const type = subjectTypeOf(s.propertyType);
    const out = runValuation({
      type, countryCode: s.countryCode as CountryCode, cityId: s.cityId, lat: s.lat, lng: s.lng, locationPrecision: 'neighbourhood',
      areaSqm: s.areaSqm, landAreaSqm: s.landAreaSqm ?? null, bedrooms: s.bedrooms ?? null, bathrooms: null, floor: s.floor ?? null,
      totalFloors: s.totalFloors ?? null, yearBuilt: s.yearBuilt ?? null, renovationYear: null, condition: null,
      hasElevator: s.hasElevator ?? null, hasParking: s.hasParking ?? null, views: s.views ?? null,
    }, pool, DEFAULT_ENGINE_CONFIG, { profile: CITIES.find((c) => c.id === s.cityId)?.profile ?? null, now: t.date });
    const city = CITIES.find((c) => c.id === s.cityId);
    const segments = { country: s.countryCode, city: s.cityId ?? 'unknown', type, priceBand: priceBand(actual), urban: city ? (city.profile === 'rural' || city.profile === 'mountain' ? 'rural' : 'urban') : 'unknown', evidence: out.evidence.dominantCategory ?? 'none' };
    v2.push({ propertyKey: t.propertyKey, actualEur: actual, predictedEur: out.estimate?.value ?? null, lowEur: out.estimate?.low ?? null, highEur: out.estimate?.high ?? null, status: out.status, segments });
    // Benchmark: plain median price/m² of the same city and type, before this sale.
    const m = methodologyFor(type);
    const local = pool.filter((p: EvidenceRecord) => p.cityId === s.cityId && m.supported && m.comparableTypes.includes(p.propertyType));
    const med = median(local.map((p) => (priceEur(p) ?? 0) / p.areaSqm).filter((x) => x > 0));
    bench.push({ propertyKey: t.propertyKey, actualEur: actual, predictedEur: local.length >= 3 && med !== null ? med * s.areaSqm : null, lowEur: null, highEur: null, status: local.length >= 3 ? 'BENCHMARK' : 'INSUFFICIENT_DATA', segments });
  }
  return BacktestReport.create({
    modelVersion: DEFAULT_ENGINE_CONFIG.modelVersion, ranAt: now, sampleSize: v2.length, verified: true,
    note: `Time split at ${cutoff.toISOString().slice(0, 10)}; evidence strictly earlier than each sale; one sale per property.`,
    overall: computeMetrics(v2),
    benchmark: computeMetrics(bench),
    breakdowns: Object.fromEntries(['country', 'city', 'type', 'priceBand', 'urban', 'evidence'].map((k) => [k, breakdown(v2, k)])),
  });
}

export const latestBacktest = () => BacktestReport.findOne().sort({ ranAt: -1 }).lean();
