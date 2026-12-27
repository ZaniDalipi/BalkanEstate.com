import { describe, expect, it } from 'vitest';
import { addDays, addMonths, clampDay, dayAfterKey, weekdayOf, weeksOf } from './calendarDays';

describe('calendarDays', () => {
  it('lays a month out in weeks from Monday', () => {
    const weeks = weeksOf('2026-12-29');
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(weeks[4]).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
    expect(weeksOf('2027-02-10')).toHaveLength(4);
  });

  it('counts over months, years and leap days', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2027-01-15', -1)).toBe('2026-12-15');
  });

  it('keeps a day within its limits', () => {
    expect(clampDay('2026-01-01', '2026-12-28', '2027-03-28')).toBe('2026-12-28');
    expect(clampDay('2028-01-01', '2026-12-28', '2027-03-28')).toBe('2027-03-28');
  });

  it('knows where each key goes', () => {
    expect(weekdayOf('2026-12-29')).toBe(1);
    expect(['Home', 'End', 'ArrowUp', 'PageDown', 'a'].map((key) => dayAfterKey('2026-12-29', key))).toEqual(['2026-12-28', '2027-01-03', '2026-12-22', '2027-01-29', null]);
  });
});
