import { describe, expect, it } from 'vitest';
import { clampTime, dayPassing, lightStops, nearestStop, sameShape, stepStop, stopOpacity } from '../domain/timeOfDay';

const VIEW = { imageUrl: 'golden.jpg', light: 'golden' as const, lights: [{ light: 'night' as const, imageUrl: 'night.jpg' }, { light: 'day' as const, imageUrl: 'day.jpg' }] };

describe('lightStops', () => {
  it('puts the pictures along the day, the view’s own among them', () => {
    expect(lightStops(VIEW).map((s) => [s.light, s.at, s.main])).toEqual([['day', 0, false], ['golden', 1, true], ['night', 3, false]]);
  });
  it('is one stop for a view without others, none without a view, and leaves out what failed to load', () => {
    expect(lightStops({ imageUrl: 'a.jpg' })).toEqual([{ light: 'day', url: 'a.jpg', at: 0, main: true }]);
    expect(lightStops(undefined)).toEqual([]);
    expect(lightStops(VIEW, new Set(['night.jpg'])).map((s) => s.light)).toEqual(['day', 'golden']);
  });
});

describe('moving through the day', () => {
  const stops = lightStops(VIEW);
  it('mixes a picture in between the place of the one before and its own', () => {
    expect(stopOpacity(stops, 0, 3)).toBe(1);
    expect([1, 2, 3].map((t) => stopOpacity(stops, 2, t))).toEqual([0, 0.5, 1]);
    expect(stopOpacity(stops, 1, 0)).toBe(0);
  });
  it('clamps, names the nearest and steps one picture at a time', () => {
    expect(clampTime(stops, 9)).toBe(3);
    expect(nearestStop(stops, 2.2)?.light).toBe('night');
    expect(stepStop(stops, 1, 1)?.light).toBe('night');
    expect(stepStop(stops, 0, -1)).toBeUndefined();
  });
  it('lets the day pass to the night, back and round to where it began', () => {
    const day = dayPassing(stops, 1)!;
    expect(day.values).toEqual([1, 3, 3, 0, 0, 1]);
    expect(day.times[0]).toBe(0);
    expect(day.times[5]).toBeCloseTo(1);
    expect([...day.times].sort((a, b) => a - b)).toEqual(day.times);
    expect(dayPassing(stops.slice(0, 1), 0)).toBeNull();
  });
});

it('sameShape allows a hair’s breadth, and unknown sizes', () => {
  expect(sameShape({ width: 1600, height: 900 }, { width: 1920, height: 1080 })).toBe(true);
  expect(sameShape({ width: 1600, height: 900 }, { width: 1600, height: 1000 })).toBe(false);
  expect(sameShape({ width: 0, height: 0 }, { width: 1, height: 2 })).toBe(true);
});
