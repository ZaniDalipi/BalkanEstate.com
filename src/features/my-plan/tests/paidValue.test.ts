import { describe, expect, it } from 'vitest';
import { paidValue } from '@/src/features/my-plan/domain/paidValue';

describe('paidValue', () => {
  it('leaves nothing to give back when nothing was paid', () => {
    expect(paidValue(0, 1, 31).remainingValue).toBe(0);
    expect(paidValue(undefined, 1, 31).remainingValue).toBe(0);
  });

  it('counts what was paid, also with a code for part of the price', () => {
    expect(paidValue(25, 1, 31).remainingValue).toBeCloseTo(24.19, 2);
    expect(paidValue(12.5, 0, 31).remainingValue).toBe(12.5);
    expect(paidValue(25, 40, 31).remainingValue).toBe(0);
  });
});
