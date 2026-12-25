import { describe, expect, it } from 'vitest';
import { clampedNumberInput, swapWithNeighbour } from '@/src/features/admin/domain/pricingProduct';

describe('pricing product rules', () => {
  it('reads a typed number with a minimum', () => {
    expect([clampedNumberInput('', 2, false), clampedNumberInput('x', 2, false), clampedNumberInput('7.9', 0, false),
      clampedNumberInput('7.9', 0, true), clampedNumberInput('-3', 1, false)]).toEqual([2, null, 7, 7.9, 1]);
  });

  it('swaps with a neighbour, or reports the end', () => {
    expect(swapWithNeighbour(['a', 'b', 'c'], 1, 'up')).toEqual(['b', 'a', 'c']);
    expect(swapWithNeighbour(['a', 'b', 'c'], 1, 'down')).toEqual(['a', 'c', 'b']);
    expect([swapWithNeighbour(['a'], 0, 'up'), swapWithNeighbour(['a'], 0, 'down')]).toEqual([null, null]);
  });
});
