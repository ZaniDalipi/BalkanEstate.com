import { describe, expect, it } from 'vitest';
import {
  calculateSunAzimuth, formatDecimalHour, formatWholeHour, getCardinalDirection,
  getCardinalDirectionFull, timePeriodGradient,
} from '@/src/features/map/domain/sunCompass';

describe('sunCompass', () => {
  it('formats decimal and whole hours as 12-hour text', () => {
    expect(formatDecimalHour(7.12)).toBe('7:07 AM');
    expect(formatDecimalHour(19.85)).toBe('7:51 PM');
    expect(formatWholeHour(0)).toBe('12:00 AM');
    expect(formatWholeHour(12)).toBe('12:00 PM');
    expect(formatWholeHour(23)).toBe('11:00 PM');
  });

  it('puts the sun south at noon, east in the morning and west in the afternoon', () => {
    expect(calculateSunAzimuth(12, 42, 172)).toBeCloseTo(180, 5);
    expect(calculateSunAzimuth(8, 42, 172)).toBeLessThan(180);
    expect(calculateSunAzimuth(16, 42, 172)).toBeGreaterThan(180);
  });

  it('names the eight compass points, wrapping at north', () => {
    expect([0, 45, 90, 135, 180, 225, 270, 315, 350].map(getCardinalDirection))
      .toEqual(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW', 'N']);
    expect(getCardinalDirectionFull(200)).toBe('South');
  });

  it('colours each part of the day, with a fallback', () => {
    expect(timePeriodGradient('dawn')).toBe('from-orange-400 to-pink-400');
    expect(timePeriodGradient('night')).toBe('from-indigo-900 to-slate-900');
    expect(timePeriodGradient('other')).toBe('from-blue-400 to-cyan-400');
  });
});
