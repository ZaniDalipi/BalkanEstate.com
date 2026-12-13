import { describe, it, expect } from 'vitest';
import { parseLocaleNumber } from '../../domain/numberParsing';
import { validateSimpleForm } from '../../domain/validation';
import { formatEur, formatPercent } from '../../domain/eurFormat';
import { resolveListingPrice } from '../../domain/priceSource';
import { fromShareParams, toShareParams } from '../../domain/shareParams';
import { resolveCountry, COUNTRY_FINANCING, usableStatistics, FINANCING_COUNTRIES } from '../../domain/countries';

describe('parseLocaleNumber', () => {
  it.each([
    ['3.2', 'rate', 3.2], ['3,2', 'rate', 3.2], ['3.25', 'rate', 3.25], ['3,25', 'rate', 3.25],
    ['1.500', 'rate', 1.5],
    ['132000', 'amount', 132000], ['132.000', 'amount', 132000], ['132,000', 'amount', 132000],
    ['132 000,50 €', 'amount', 132000.5], ['€132,000.00', 'amount', 132000], ['1.234.567', 'amount', 1234567],
    ['1,234,567.89', 'amount', 1234567.89], ['0,5', 'amount', 0.5], ['26400.5', 'amount', 26400.5],
    ['132 000 EUR', 'amount', 132000], ['-5', 'amount', -5],
  ] as const)('%s (%s) → %d', (raw, kind, expected) => {
    expect(parseLocaleNumber(raw, kind)).toBeCloseTo(expected, 10);
  });
  it.each(['', 'abc', '1.2.3,4,5', '1,23,4', '.', '3,2%x'])('rejects "%s"', (raw) => {
    expect(parseLocaleNumber(raw, 'amount')).toBeNull();
  });
});

describe('validateSimpleForm', () => {
  const ok = { price: '132.000', down: '20', downBasis: 'percent' as const, years: '25', rate: '3,2' };
  it('accepts the reference case in local notation', () => {
    const r = validateSimpleForm(ok);
    expect(r).toEqual({ ok: true, value: { propertyPrice: 132000, downPayment: 26400, annualRatePct: 3.2, months: 300 } });
  });
  it('reports each problem next to its field', () => {
    const r = validateSimpleForm({ price: '', down: '120', downBasis: 'percent', years: '0', rate: '-1' });
    expect(r.ok).toBe(false);
    if (r.ok === false) expect(r.errors).toEqual({ price: 'required', down: 'percentAbove100', years: 'yearsRange', rate: 'negative' });
  });
  it.each([
    [{ years: '41' }, 'years', 'yearsRange'], [{ years: '2.5' }, 'years', 'yearsWhole'],
    [{ rate: '31' }, 'rate', 'rateRange'], [{ rate: 'x' }, 'rate', 'notANumber'],
    [{ price: '0' }, 'price', 'priceZero'], [{ price: '2000000000' }, 'price', 'priceTooHigh'],
    [{ down: '200000', downBasis: 'amount' as const }, 'down', 'downAbovePrice'],
  ])('rejects %o', (patch, field, code) => {
    const r = validateSimpleForm({ ...ok, ...patch });
    expect(r.ok).toBe(false);
    if (r.ok === false) expect(r.errors[field as 'price']).toBe(code);
  });
  it('allows zero interest, 40 years and 0% or 100% own money', () => {
    expect(validateSimpleForm({ ...ok, rate: '0', years: '40', down: '0' }).ok).toBe(true);
    expect(validateSimpleForm({ ...ok, down: '100' }).ok).toBe(true);
  });
});

const plain = (s: string): string => s.replace(/[\u00a0\u202f]/g, ' ');

describe('formatEur', () => {
  it('always uses EUR, only the locale changes separators', () => {
    expect(formatEur(132000, 'en', { decimals: 2 })).toBe('€132,000.00');
    expect(plain(formatEur(132000, 'mk', { decimals: 2 }))).toBe('132.000,00 €');
    expect(plain(formatEur(511.82100483, 'sr', { decimals: 2 }))).toBe('511,82 €');
    for (const l of ['en', 'sq-AL', 'mk', 'sr', 'el', 'bg', 'hr', 'bs', 'sr-Latn-ME']) {
      expect(formatEur(1, l)).toMatch(/€/);
    }
    expect(formatEur(1, 'ro')).toMatch(/€|EUR/);
  });
  it('never shows −0, NaN or Infinity', () => {
    expect(formatEur(-0.2, 'en')).toBe('€0');
    expect(formatEur(Number.NaN, 'en')).toBe('€0');
    expect(formatEur(Number.POSITIVE_INFINITY, 'en')).toBe('€0');
  });
  it('does not change the underlying value', () => {
    const v = 511.82100483;
    formatEur(v, 'en', { decimals: 2 });
    expect(v).toBe(511.82100483);
  });
  it('formats percentages', () => {
    expect(formatPercent(3.2, 'en')).toBe('3.2%');
  });
});

describe('resolveListingPrice', () => {
  it('uses a numeric EUR price', () => {
    expect(resolveListingPrice({ price: 132000, currency: 'EUR' })).toEqual({ kind: 'listing', eur: 132000 });
    expect(resolveListingPrice({ price: 132000 })).toEqual({ kind: 'listing', eur: 132000 });
  });
  it('never relabels a non-EUR price as euros', () => {
    expect(resolveListingPrice({ price: 8_000_000, currency: 'MKD' })).toEqual({ kind: 'needsInput', reason: 'nonEur' });
  });
  it('asks for a price when negotiable or on request', () => {
    expect(resolveListingPrice({ price: 150000, isNegotiable: true })).toEqual({ kind: 'needsInput', reason: 'negotiable' });
    expect(resolveListingPrice({ price: 0 })).toEqual({ kind: 'needsInput', reason: 'onRequest' });
    expect(resolveListingPrice(null)).toEqual({ kind: 'needsInput', reason: 'none' });
  });
});

describe('share params', () => {
  it('round-trips only non-sensitive values', () => {
    const p = toShareParams({ price: 132000, downPct: 20, years: 25, ratePct: 3.2 });
    expect([...p.keys()].sort()).toEqual(['fd', 'fp', 'fr', 'fy']);
    expect(fromShareParams(p)).toEqual({ price: 132000, downPct: 20, years: 25, ratePct: 3.2 });
  });
  it('rejects tampered values', () => {
    expect(fromShareParams(new URLSearchParams('fp=132000&fd=120&fy=25&fr=3.2'))).toBeNull();
    expect(fromShareParams(new URLSearchParams('fp=132000&fd=20&fy=25'))).toBeNull();
  });
});

describe('countries', () => {
  it('resolves codes and names, including Kosovo', () => {
    expect(resolveCountry('mk')).toBe('MK');
    expect(resolveCountry('North Macedonia')).toBe('MK');
    expect(resolveCountry('Kosovo')).toBe('XK');
    expect(resolveCountry('Bosnia and Herzegovina')).toBe('BA');
    expect(resolveCountry('France')).toBeNull();
  });
  it('covers all ten markets and ships no unverified rate', () => {
    expect(FINANCING_COUNTRIES).toHaveLength(10);
    for (const c of FINANCING_COUNTRIES) {
      expect(usableStatistics(COUNTRY_FINANCING[c], '2026-12-11')).toEqual([]);
      expect(COUNTRY_FINANCING[c].centralBank.url).toMatch(/^https:\/\//);
    }
  });
});
