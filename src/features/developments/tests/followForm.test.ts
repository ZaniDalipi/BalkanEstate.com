import { describe, expect, it } from 'vitest';
import { DEFAULT_FOLLOW_PREFS, FOLLOW_PREF_KEYS, followFilterProblem, parseFilterNumber } from '../domain/followForm';

describe('followForm', () => {
  it('the defaults alert on everything but new buildings, and every default has a checkbox', () => {
    expect(DEFAULT_FOLLOW_PREFS).toEqual({ newUnits: true, priceReductions: true, availabilityChanges: true, newBuildings: false });
    expect([...FOLLOW_PREF_KEYS].sort()).toEqual(Object.keys(DEFAULT_FOLLOW_PREFS).sort());
  });

  it.each([
    ['', undefined],
    ['   ', undefined],
    ['0', 0],
    ['3', 3],
    ['2.5', 2.5],
    ['-1', undefined],
    ['abc', undefined],
  ])('parseFilterNumber(%j) is %j', (input, out) => {
    expect(parseFilterNumber(input)).toBe(out);
  });

  it('reports the first range whose min is above its max', () => {
    expect(followFilterProblem({})).toBeNull();
    expect(followFilterProblem({ minBeds: 2, maxBeds: 2, minPrice: 1, maxPrice: 5 })).toBeNull();
    expect(followFilterProblem({ minBeds: 3, maxBeds: 2 })).toBe('follow.errBeds');
    expect(followFilterProblem({ minPrice: 9, maxPrice: 1, minArea: 9, maxArea: 1 })).toBe('follow.errPrice');
    expect(followFilterProblem({ minArea: 90, maxArea: 40 })).toBe('follow.errArea');
    expect(followFilterProblem({ minBeds: 5 })).toBeNull();
  });
});
