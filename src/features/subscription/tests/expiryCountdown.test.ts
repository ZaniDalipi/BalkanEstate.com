import { describe, expect, it } from 'vitest';
import { countdownTiles, showsCountdown } from '../domain/expiryCountdown';

const NOW = new Date('2026-12-26T22:00:00Z');
const texts = (expiresAt: string) => countdownTiles(expiresAt, NOW).tiles.map((tile) => tile.text);

describe('countdownTiles', () => {
  it('shows hours, minutes and seconds in two digits on the last day', () => {
    expect(texts('2026-12-26T22:59:05Z')).toEqual(['00', '59', '05']);
  });

  it('puts the days in front while a full one is left', () => {
    expect(texts('2026-12-29T01:02:03Z')).toEqual(['2', '03', '02', '03']);
  });

  it('is done, at zero, once the moment has passed', () => {
    expect(countdownTiles('2026-12-26T21:59:59Z', NOW)).toMatchObject({ done: true, tiles: [{ value: 0 }, { value: 0 }, { value: 0 }] });
  });

  it('does not show NaN for a date it cannot read', () => {
    expect(texts('soon')).toEqual(['00', '00', '00']);
  });
});

describe('showsCountdown', () => {
  const ending = { daysRemaining: 7, isExpired: false, autoRenewing: false };
  it('counts down in the last week only', () => {
    expect(showsCountdown(ending)).toBe(true);
    expect(showsCountdown({ ...ending, daysRemaining: 8 })).toBe(false);
  });
  it('does not for a plan that renews itself or has ended', () => {
    expect(showsCountdown({ ...ending, autoRenewing: true })).toBe(false);
    expect(showsCountdown({ ...ending, isExpired: true })).toBe(false);
    expect(showsCountdown({ ...ending, daysRemaining: 0 })).toBe(false);
  });
});
