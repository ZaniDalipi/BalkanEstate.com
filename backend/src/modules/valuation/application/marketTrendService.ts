/**
 * A trend series only from genuine stored history: the city's quarterly
 * listing price records. They are asking prices and are labelled as such;
 * with fewer than four well-sampled quarters no chart is offered.
 */

import CityPriceQuarter from '../../../models/CityPriceQuarter';
import { escapeRegex } from '../../../shared/utils/escapeRegex';
import { citySpellings } from '../../../shared/places/places';
import { loadOwned, type Requester } from './valuationService';

export async function trendForValuation(id: string, requester: Requester) {
  const run = await loadOwned(id, requester);
  const names = run.cityId ? citySpellings(run.cityId) : [];
  const all = names.length ? names : run.cityName ? [run.cityName] : [];
  if (all.length === 0) return { basis: 'asking_prices' as const, points: [] };
  const rows = await CityPriceQuarter.find({ countryCode: run.countryCode, city: { $in: all.map((n) => new RegExp(`^${escapeRegex(n)}$`, 'i')) }, sampleCount: { $gte: 10 } })
    .sort({ year: 1, quarter: 1 })
    .select('period medianPricePerSqm sampleCount')
    .lean<{ period: string; medianPricePerSqm: number; sampleCount: number }[]>();
  const points = rows.filter((r) => r.medianPricePerSqm > 0).map((r) => ({ period: r.period, medianPricePerSqm: Math.round(r.medianPricePerSqm), sampleCount: r.sampleCount }));
  return { basis: 'asking_prices' as const, points: points.length >= 4 ? points.slice(-12) : [] };
}
