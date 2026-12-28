import { describe, expect, it } from 'vitest';
import { choicesWithin, daysToExtend, fittingChoice, PROMOTION_DAYS } from '../domain/promotionDays';

const now = new Date('2026-06-01T12:00:00Z');
const inDays = (days: number) => new Date(now.getTime() + days * 86_400_000);

describe('how long a promotion lasts', () => {
  it('is offered for 7, 15 and 30 days', () => expect(PROMOTION_DAYS).toEqual([7, 15, 30]));

  it.each([[20, 10], [30, 0], [80, 0], [-5, 30], [0, 30]])('with %i days left, %i more are possible', (left, possible) => {
    expect(daysToExtend(inDays(left), now)).toBe(possible);
  });

  it('allows everything when the end is not known', () => {
    expect(daysToExtend(undefined, now)).toBe(30);
    expect(daysToExtend('not a date', now)).toBe(30);
  });

  it('offers only what fits', () => {
    expect(choicesWithin(10)).toEqual([7]);
    expect(choicesWithin(3)).toEqual([]);
  });

  it('falls back to the longest choice that fits', () => {
    expect(fittingChoice(30, 16)).toBe(15);
    expect(fittingChoice(7, 16)).toBe(7);
    expect(fittingChoice(30, 2)).toBe(30);
  });
});
