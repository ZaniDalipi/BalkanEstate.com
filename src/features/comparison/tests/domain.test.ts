import { describe, it, expect } from 'vitest';
import { allLand, bestValue, BEST_DIRECTION, isBestValue } from '../domain/comparison';

const homes = [
  { price: 120000, beds: 3, yearBuilt: 2015, propertyType: 'house' },
  { price: 98000, beds: 2, yearBuilt: undefined, propertyType: 'land' },
  { price: 150000, beds: 3, yearBuilt: 2021, propertyType: 'apartment' },
];

describe('comparison rules', () => {
  it('finds the cheapest price and the most of everything else', () => {
    expect(bestValue(homes, 'price', BEST_DIRECTION.price)).toBe(98000);
    expect(bestValue(homes, 'beds', BEST_DIRECTION.beds)).toBe(3);
    expect(bestValue(homes, 'yearBuilt', BEST_DIRECTION.yearBuilt)).toBe(2021);
    expect(bestValue([{ price: undefined }], 'price', 'min')).toBeNull();
  });

  it('marks only a number equal to the best', () => {
    expect(isBestValue(3, 3)).toBe(true);
    expect(isBestValue('3', 3)).toBe(false);
    expect(isBestValue(3, null)).toBe(false);
    expect(isBestValue(0, 0)).toBe(true);
  });

  it('skips building rows only when every home is land', () => {
    expect(allLand(homes)).toBe(false);
    expect(allLand([{ propertyType: 'land' }, { propertyType: 'land' }])).toBe(true);
  });
});
