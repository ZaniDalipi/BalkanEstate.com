import { describe, it, expect } from 'vitest';
import { t } from '@/src/features/developments/components/public/explorer/__tests__/i18nMock';
import {
  bedsBathsSummary, checkRange, compactPrice, parseWholeNumber, priceSummary, propertyTypeSummary,
} from '../domain/quickFilterSummary';

describe('compactPrice', () => {
  it('shortens thousands and millions', () => {
    expect(compactPrice(950)).toBe('€950');
    expect(compactPrice(120_000)).toBe('€120k');
    expect(compactPrice(1_250_000)).toBe('€1.3M');
    expect(compactPrice(2_000_000)).toBe('€2M');
  });
});

describe('priceSummary', () => {
  it('reads a range, a floor, a ceiling, or nothing', () => {
    expect(priceSummary({ minPrice: 100_000, maxPrice: 300_000 }, t)).toBe('€100k–€300k');
    expect(priceSummary({ minPrice: 100_000, maxPrice: null }, t)).toBe('€100k+');
    expect(priceSummary({ minPrice: null, maxPrice: 300_000 }, t)).toBe('Up to €300k');
    expect(priceSummary({ minPrice: null, maxPrice: null }, t)).toBeNull();
  });
});

describe('bedsBathsSummary', () => {
  it('names whichever of beds and baths is asked for', () => {
    expect(bedsBathsSummary({ beds: 2, baths: 1, livingRooms: null, minKitchens: null }, t)).toBe('2+ bd · 1+ ba');
    expect(bedsBathsSummary({ beds: 3, baths: null, livingRooms: 1, minKitchens: null }, t)).toBe('3+ bd · 1+ living');
    expect(bedsBathsSummary({ beds: null, baths: null, livingRooms: null, minKitchens: null }, t)).toBeNull();
  });
});

describe('propertyTypeSummary', () => {
  it('names the chosen type, and nothing for any type', () => {
    expect(propertyTypeSummary({ propertyType: 'apartment' }, t)).toBe('Apartment');
    expect(propertyTypeSummary({ propertyType: 'any' }, t)).toBeNull();
  });
});

describe('parseWholeNumber', () => {
  it('reads digits whatever the separators, and empty or zero as no limit', () => {
    expect(parseWholeNumber('120.000')).toBe(120_000);
    expect(parseWholeNumber('120 000 €')).toBe(120_000);
    expect(parseWholeNumber('')).toBeNull();
    expect(parseWholeNumber('0')).toBeNull();
  });
});

describe('checkRange', () => {
  it('refuses a minimum above the maximum', () => {
    expect(checkRange(300, 100)).toEqual({ ok: false, error: 'minAboveMax' });
    expect(checkRange(100, 300)).toEqual({ ok: true });
    expect(checkRange(null, 100)).toEqual({ ok: true });
  });
});
