import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { PropertyValuation } from '../domain/valuation';
import { addToHistory, mergeHistories, removeFromHistory, valuationKey } from '../domain/valuationHistory';
import {
  INITIAL_FORM_VALUES,
  canSubmitValuation,
  parseOptionalInt,
  parseSize,
  toValuationInput,
  toggleView,
  totalRooms,
} from '../domain/valuationForm';
import { confidenceLevel, nonZeroAdjustments, presentExtraRooms, reportReference } from '../domain/valuationReport';
import {
  benchmarkDifference,
  comparisonBarPct,
  findReferenceByCountryName,
  getMarketReference,
  initialReferenceCode,
  officialBenchmark,
} from '../domain/marketReference';
import { clearHistory, readHistory, removeValuation, saveValuation } from '../data/valuationHistoryStore';

const valuation = (over: Partial<PropertyValuation> = {}): PropertyValuation => ({
  _id: '', address: 'Rr. A 1', city: 'Tirana', country: 'Albania', propertyType: 'apartment',
  sqft: 80, beds: 2, baths: 1, estimatedValue: 150000, valueLow: 140000, valueHigh: 160000,
  pricePerSqm: 1875, confidenceScore: 80,
  breakdown: {
    baseValue: 140000, locationAdjustment: 5000, conditionAdjustment: 0, amenitiesAdjustment: 0,
    marketTrendAdjustment: 0, sizeAdjustment: 0, ageAdjustment: -2000,
  },
  comparables: [], marketTrend: 'stable', avgDaysOnMarket: 40, demandScore: 60, aiInsights: '',
  dataSource: 'calculated', createdAt: '', expiresAt: '',
  ...over,
});

describe('valuation history rules', () => {
  it('keys by server id, else by place, size and value', () => {
    expect(valuationKey(valuation({ _id: 'abc' }))).toBe('abc');
    expect(valuationKey(valuation())).toBe('Rr. A 1|Tirana|Albania|80|150000');
  });

  it('puts a valuation on top, moving a repeat and stamping a missing date', () => {
    const a = valuation({ _id: 'a', createdAt: '2026-01-01' });
    const b = valuation({ _id: 'b', createdAt: '2026-01-02' });
    const next = addToHistory([b, a], { ...a, createdAt: '' }, '2026-02-01');
    expect(next.map(v => v._id)).toEqual(['a', 'b']);
    expect(next[0].createdAt).toBe('2026-02-01');
  });

  it('removes by key', () => {
    const list = [valuation({ _id: 'a' }), valuation({ _id: 'b' })];
    expect(removeFromHistory(list, 'a').map(v => v._id)).toEqual(['b']);
  });

  it('merges newest first, the server copy winning on conflict', () => {
    const local = [valuation({ _id: 'a', createdAt: '2026-01-01', estimatedValue: 1 }), valuation({ _id: 'c', createdAt: '2026-03-01' })];
    const server = [valuation({ _id: 'a', createdAt: '2026-01-01', estimatedValue: 2 }), valuation({ _id: 'b', createdAt: '2026-02-01' })];
    const merged = mergeHistories(local, server);
    expect(merged.map(v => v._id)).toEqual(['c', 'b', 'a']);
    expect(merged[2].estimatedValue).toBe(2);
  });
});

describe('valuation history store (localStorage)', () => {
  // The global test setup stubs localStorage with no-op mocks; back them with a map here.
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.mocked(window.localStorage.getItem).mockImplementation(key => data.get(key) ?? null);
    vi.mocked(window.localStorage.setItem).mockImplementation((key, value) => { data.set(key, value); });
  });

  it('saves, reads, removes and clears', () => {
    saveValuation(valuation({ _id: 'a' }));
    saveValuation(valuation({ _id: 'b' }));
    expect(readHistory().map(v => v._id)).toEqual(['b', 'a']);
    expect(removeValuation('b').map(v => v._id)).toEqual(['a']);
    clearHistory();
    expect(readHistory()).toEqual([]);
  });

  it('caps the list at 25 and survives corrupt storage', () => {
    for (let i = 0; i < 30; i++) saveValuation(valuation({ _id: `v${i}` }));
    expect(readHistory()).toHaveLength(25);
    window.localStorage.setItem('be:valuation-history:v1', '{not json');
    expect(readHistory()).toEqual([]);
  });
});

describe('valuation form rules', () => {
  const place = { address: 'Rr. A 1', city: 'Tirana', country: 'Albania' };

  it('needs a place and a size', () => {
    expect(canSubmitValuation(INITIAL_FORM_VALUES)).toBe(false);
    expect(canSubmitValuation({ ...INITIAL_FORM_VALUES, ...place })).toBe(true);
    expect(canSubmitValuation({ ...INITIAL_FORM_VALUES, ...place, sqft: 0 })).toBe(false);
  });

  it('parses the size and optional numbers', () => {
    expect(parseSize('')).toBe(0);
    expect(parseSize('1a2')).toBe(12);
    expect(parseSize('0')).toBe(1);
    expect(parseOptionalInt('')).toBeUndefined();
    expect(parseOptionalInt('7')).toBe(7);
  });

  it('counts rooms and toggles views', () => {
    expect(totalRooms(INITIAL_FORM_VALUES)).toBe(5);
    expect(toggleView([], 'sea')).toEqual(['sea']);
    expect(toggleView(['sea', 'city'], 'sea')).toEqual(['city']);
  });

  it('builds the request, leaving out an empty view list', () => {
    const input = toValuationInput({ ...INITIAL_FORM_VALUES, ...place }, 'sq');
    expect(input.viewTypes).toBeUndefined();
    expect(input.language).toBe('sq');
    expect(input.sqft).toBe(80);
    expect(toValuationInput({ ...INITIAL_FORM_VALUES, viewTypes: ['sea'] }, 'en').viewTypes).toEqual(['sea']);
  });
});

describe('valuation report rules', () => {
  it('bands the confidence score', () => {
    expect([confidenceLevel(75), confidenceLevel(74), confidenceLevel(50), confidenceLevel(49)])
      .toEqual(['high', 'medium', 'medium', 'low']);
  });

  it('shortens the reference', () => {
    expect(reportReference('64f0abc123def')).toBe('123DEF');
    expect(reportReference(undefined)).toBe('LOCAL');
  });

  it('lists only adjustments and extra rooms that are present', () => {
    expect(nonZeroAdjustments(valuation().breakdown)).toEqual([
      { field: 'locationAdjustment', value: 5000 },
      { field: 'ageAdjustment', value: -2000 },
    ]);
    expect(presentExtraRooms(valuation({ kitchens: 1, offices: 0 }))).toEqual([{ field: 'kitchens', value: 1 }]);
  });
});

describe('market reference rules', () => {
  it('resolves the starting country', () => {
    expect(initialReferenceCode('AL')).toBe('AL');
    expect(initialReferenceCode(undefined, 'Albania')).toBe('AL');
    expect(initialReferenceCode(undefined, 'North Macedonia')).toBe('MK');
    expect(initialReferenceCode(undefined, 'Atlantis')).toBe('MK');
    expect(initialReferenceCode()).toBe('MK');
    expect(findReferenceByCountryName('Atlantis')).toBeUndefined();
  });

  it('uses the backend figure when there is one, else the curated capital value', () => {
    const mk = getMarketReference('MK');
    expect(officialBenchmark(mk).value).toBe(1850);
    expect(officialBenchmark(mk).isFallback).toBe(true);
    expect(officialBenchmark(mk, { avgPricePerSqm: 0 }).isFallback).toBe(true);
    const fromApi = officialBenchmark(mk, { avgPricePerSqm: 2000, officialSourceName: 'X' });
    expect(fromApi).toMatchObject({ value: 2000, sourceName: 'X', isFallback: false, period: '2025' });
  });

  it('compares a property with the benchmark', () => {
    expect(benchmarkDifference(undefined, 1000)).toBeNull();
    expect(benchmarkDifference(1200, 0)).toBeNull();
    expect(benchmarkDifference(1200, 1000)).toEqual({ pct: 20, isAbove: true });
    expect(benchmarkDifference(800, 1000)).toEqual({ pct: -20, isAbove: false });
    expect(comparisonBarPct(10, 1000)).toBe(4);
    expect(comparisonBarPct(500, 1000)).toBe(50);
    expect(comparisonBarPct(5, 0)).toBe(0);
  });
});
