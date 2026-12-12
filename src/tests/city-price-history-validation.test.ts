/**
 * City price history — checked where it enters the app
 *
 * A response that isn't a price history is refused (the card then offers a
 * retry); one with a few bad quarters keeps the good ones, in order, once
 * each. The recorded count is recomputed, never trusted, and only an https
 * source link is kept.
 */

import { describe, it, expect } from 'vitest';
import {
  sanitizeCityPriceHistory,
  sanitizeQuarterlyPricePoint,
  validateCityPriceHistory,
} from '../shared/utils/validation';

const response = (overrides: Record<string, unknown> = {}) => ({
  city: 'Tirana',
  country: 'Albania',
  countryCode: 'AL',
  dataSource: 'bis',
  recordedQuarters: 99,
  bisSeriesId: 'Q:ALB:N:628:A',
  fredUrl: 'https://fred.stlouisfed.org/series/QABD628BIS',
  lastUpdated: '2026-12-10T00:00:00.000Z',
  history: [
    { period: '2026-Q4', year: 2026, quarter: 4, pricePerSqm: 2450, indexValue: 120, recorded: true, sampleCount: 1, complete: false },
    { period: '2026-Q3', year: 2026, quarter: 3, pricePerSqm: 2400, indexValue: 118, recorded: false },
  ],
  ...overrides,
});

describe('validateCityPriceHistory', () => {
  it('accepts a well-formed response', () => {
    expect(validateCityPriceHistory(response())).toEqual({ isValid: true });
  });

  it('explains what is wrong with a malformed one', () => {
    expect(validateCityPriceHistory(null).isValid).toBe(false);
    expect(validateCityPriceHistory(response({ city: 5 })).error).toBe('Price history is missing its city');
    expect(validateCityPriceHistory(response({ dataSource: 'guess' })).error).toBe('Price history has an unknown source');
    expect(validateCityPriceHistory(response({ history: 'none' })).error).toBe('Price history has no quarters');
  });
});

describe('sanitizeQuarterlyPricePoint', () => {
  it('takes year and quarter from the period and coerces flags', () => {
    expect(sanitizeQuarterlyPricePoint({ period: '2025-Q2', year: 1999, quarter: 9, pricePerSqm: 1800, indexValue: 'x', recorded: 'yes' })).toEqual({
      period: '2025-Q2', year: 2025, quarter: 2, pricePerSqm: 1800, indexValue: 0, recorded: false,
    });
  });

  it('drops points without a usable period or price', () => {
    expect(sanitizeQuarterlyPricePoint({ period: '2025-Q5', pricePerSqm: 1800 })).toBeUndefined();
    expect(sanitizeQuarterlyPricePoint({ period: '2025-Q1', pricePerSqm: 0 })).toBeUndefined();
    expect(sanitizeQuarterlyPricePoint({ period: '2025-Q1', pricePerSqm: Number.NaN })).toBeUndefined();
    expect(sanitizeQuarterlyPricePoint('2025-Q1')).toBeUndefined();
  });

  it('keeps a reading count only when it is a positive whole number', () => {
    expect(sanitizeQuarterlyPricePoint({ period: '2025-Q1', pricePerSqm: 1, sampleCount: 2.5 })).not.toHaveProperty('sampleCount');
  });
});

describe('sanitizeCityPriceHistory', () => {
  it('orders quarters, drops bad ones, de-duplicates and recounts recorded quarters', () => {
    const history = sanitizeCityPriceHistory(response({
      history: [
        ...response().history,
        { period: 'garbage', pricePerSqm: 1 },
        { period: '2026-Q3', pricePerSqm: 2410, indexValue: 118, recorded: false },
      ],
    }));
    expect(history?.history.map((p) => [p.period, p.pricePerSqm])).toEqual([['2026-Q3', 2410], ['2026-Q4', 2450]]);
    expect(history?.recordedQuarters).toBe(1);
  });

  it('keeps only an https source link', () => {
    expect(sanitizeCityPriceHistory(response())?.fredUrl).toBe('https://fred.stlouisfed.org/series/QABD628BIS');
    expect(sanitizeCityPriceHistory(response({ fredUrl: 'javascript:alert(1)' }))?.fredUrl).toBeNull();
    expect(sanitizeCityPriceHistory(response({ fredUrl: 'http://example.com' }))?.fredUrl).toBeNull();
  });

  it('refuses something that is not a price history', () => {
    expect(sanitizeCityPriceHistory({ success: false, message: 'oops' })).toBeNull();
  });
});
