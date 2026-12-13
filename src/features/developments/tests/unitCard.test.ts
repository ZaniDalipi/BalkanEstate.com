import { describe, expect, it } from 'vitest';
import type { PublicUnit } from '../domain/types';
import { orientationKey, showsBedrooms, unitHighlights } from '../domain/unitCard';

const unit = (over: Partial<PublicUnit>): PublicUnit =>
  ({ id: 'u', unitType: 'apartment', availability: 'available', listingIds: [], ...over }) as PublicUnit;

describe('unitHighlights', () => {
  it('puts the 360° tour first, then characteristics, then features, at most three', () => {
    const keys = unitHighlights(unit({ virtualTourUrl: 'https://tour', terraces: 1, balconies: 2, features: ['sea_view'] })).map((h) => h.key);
    expect(keys).toEqual(['explorer.tour.label', 'explorer.flag.terrace', 'explorer.flag.balcony']);
  });

  it('skips features already shown as a characteristic and unknown ones', () => {
    const keys = unitHighlights(unit({ features: ['penthouse', 'sea_view', 'mystery'] })).map((h) => h.key);
    expect(keys).toEqual(['explorer.flag.penthouse', 'feature.sea_view']);
  });
});

describe('showsBedrooms', () => {
  it('only for homes that say how many', () => {
    expect(showsBedrooms(unit({ beds: 2 }))).toBe(true);
    expect(showsBedrooms(unit({ beds: 0, unitType: 'studio' }))).toBe(true);
    expect(showsBedrooms(unit({ beds: 5, unitType: 'retail' }))).toBe(false);
    expect(showsBedrooms(unit({}))).toBe(false);
  });
});

it('orientationKey matches the translation keys however it was written', () => {
  expect(orientationKey('southWest')).toBe('southwest');
  expect(orientationKey('South-East')).toBe('southeast');
  expect(orientationKey('north')).toBe('north');
});
