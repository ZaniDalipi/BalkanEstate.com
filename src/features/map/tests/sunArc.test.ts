import { describe, expect, it } from 'vitest';
import {
  calculateLocalSolarTime,
  calculateSunriseSunset,
  celestialPosition,
  getDayOfYear,
  getMaxSunAltitude,
  getSunColor,
} from '../domain/sunArc';

describe('sun arc rules', () => {
  it('counts the day of the year from 1 January', () => {
    expect(getDayOfYear(new Date(2024, 0, 1, 12))).toBe(1);
    expect(getDayOfYear(new Date(2024, 11, 31, 12))).toBe(366);
  });

  it('turns UTC and longitude into local solar time within 0-24 h', () => {
    expect(calculateLocalSolarTime(30, new Date('2024-06-21T10:30:00Z'))).toBeCloseTo(12.5, 10);
    expect(calculateLocalSolarTime(-30, new Date('2024-06-21T01:00:00Z'))).toBeCloseTo(23, 10);
  });

  it('gives longer days in summer and a higher sun', () => {
    const summer = calculateSunriseSunset(42, 172);
    const winter = calculateSunriseSunset(42, 355);
    expect(summer.sunset - summer.sunrise).toBeGreaterThan(winter.sunset - winter.sunrise);
    expect(getMaxSunAltitude(42, 172)).toBeGreaterThan(getMaxSunAltitude(42, 355));
  });

  it('colours the sun by altitude', () => {
    expect(getSunColor(2).body).toBe('#FF5722');
    expect(getSunColor(10).body).toBe('#FF9800');
    expect(getSunColor(20).body).toBe('#FFC107');
    expect(getSunColor(60).body).toBe('#FFEB3B');
  });

  it('puts the sun mid-sky at solar noon and the moon on its own arc at night', () => {
    const times = calculateSunriseSunset(42, 172);
    const noon = celestialPosition((times.sunrise + times.sunset) / 2, 42, 172, { ...times, isDay: true });
    expect(noon).toMatchObject({ isSun: true, scale: 1, isGoldenHour: false });
    expect(noon.x).toBeCloseTo(50, 10);
    const night = celestialPosition(times.sunset, 42, 172, { ...times, isDay: false });
    expect(night).toEqual({ x: 95, y: 55, isSun: false, colors: null, scale: 0.9, isGoldenHour: false });
  });
});
