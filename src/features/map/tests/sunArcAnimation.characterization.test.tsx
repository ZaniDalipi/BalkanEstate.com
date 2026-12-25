/**
 * Characterization of the map's sun and moon before the split: where the
 * body sits for a given hour, season and latitude, its colours and size at
 * low and high sun, the moon at night, the day/night report, the clock that
 * starts from local solar time and creeps on every 6 s, and the exported
 * sunrise/sunset and season helpers.
 */
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, render } from '@testing-library/react';
import SunArcAnimation, {
  calculateSunriseSunset,
  getSeasonDayOfYear,
  type Season,
} from '@/src/features/map/presentation/components/SunArcAnimation';

afterEach(() => vi.useRealTimers());

const body = (c: HTMLElement) => c.firstElementChild as HTMLElement;
const draw = (hour: number, season: Season, latitude = 42, extra: Record<string, unknown> = {}) =>
  render(<SunArcAnimation hour={hour} enabled isNightMode={false} useRealTime={false} season={season} latitude={latitude} {...extra} />);

describe('SunArcAnimation (characterization)', () => {
  it('draws nothing when disabled', () => {
    const { container } = render(<SunArcAnimation hour={12} enabled={false} isNightMode={false} useRealTime={false} />);
    expect(container.innerHTML).toBe('');
  });

  it.each([
    ['midday summer', 12, 'summer' as Season, 42],
    ['morning spring', 7.5, 'spring' as Season, 42],
    ['golden hour winter', 16.3, 'winter' as Season, 45],
    ['night autumn', 22, 'autumn' as Season, 40],
    ['before dawn summer', 3, 'summer' as Season, 41],
  ])('%s: position and markup', (_name, hour, season, lat) => {
    const { container } = draw(hour, season, lat);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('reports day or night with the sun times, and again when it turns', () => {
    const onDayNightChange = vi.fn();
    const { rerender } = draw(12, 'summer', 42, { onDayNightChange });
    expect(onDayNightChange).toHaveBeenLastCalledWith(true, expect.objectContaining({ isDay: true, dayOfYear: 172 }));
    const [, info] = onDayNightChange.mock.calls[0];
    expect(info.sunrise).toBeCloseTo(calculateSunriseSunset(42, 172).sunrise, 10);
    rerender(<SunArcAnimation hour={23} enabled isNightMode={false} useRealTime={false} season="summer" latitude={42} onDayNightChange={onDayNightChange} />);
    expect(onDayNightChange).toHaveBeenLastCalledWith(false, expect.objectContaining({ isDay: false }));
  });

  it('starts the real-time clock at local solar time and moves it on every 6 s', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(new Date('2024-06-21T10:00:00Z'));
    const { container } = render(<SunArcAnimation hour={0} enabled isNightMode={false} longitude={30} latitude={42} season="summer" />);
    const start = body(container).style.left;
    // 10:00 UTC at 30°E is 12:00 solar: the sun is at its height, mid-sky.
    expect(Number.parseFloat(start)).toBeCloseTo(100 - ((12 - calculateSunriseSunset(42, 172).sunrise) / (calculateSunriseSunset(42, 172).sunset - calculateSunriseSunset(42, 172).sunrise)) * 100, 6);
    act(() => { vi.advanceTimersByTime(6000 * 50); });
    expect(Number.parseFloat(body(container).style.left)).toBeLessThan(Number.parseFloat(start));
  });

  it('exports the sunrise/sunset maths and the season days', () => {
    expect(calculateSunriseSunset(42, 172)).toMatchSnapshot();
    expect(calculateSunriseSunset(80, 172)).toEqual({ sunrise: 0, sunset: 24 });
    expect(calculateSunriseSunset(80, 355)).toEqual({ sunrise: 12, sunset: 12 });
    expect(getSeasonDayOfYear('winter')).toBe(355);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2024, 1, 10, 12));
    expect(getSeasonDayOfYear('current')).toBe(41);
  });
});
