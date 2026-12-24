import { clockMinutes, isOptionalClockTime, viewingSlots } from '../../shared/utils/clockTime';

describe('clock times (24-hour hh:mm)', () => {
  it('reads real times only', () => {
    expect(clockMinutes('00:00')).toBe(0);
    expect(clockMinutes('23:59')).toBe(1439);
    expect(clockMinutes('9:05')).toBe(545);
    for (const bad of ['24:00', '12:60', '-1:00', '99:99', '12', 'noon', '', 1200, null]) {
      expect(clockMinutes(bad)).toBeNull();
    }
  });

  it('lets an unset time through but not a bad one', () => {
    expect(isOptionalClockTime(undefined)).toBe(true);
    expect(isOptionalClockTime('')).toBe(true);
    expect(isOptionalClockTime('14:00')).toBe(true);
    expect(isOptionalClockTime('25:00')).toBe(false);
  });
});

describe('viewingSlots', () => {
  it('lists the slots that fit before the end time', () => {
    expect(viewingSlots('09:00', '10:30', 30)).toEqual(['09:00', '09:30', '10:00']);
    expect(viewingSlots('09:00', '09:20', 30)).toEqual([]);
  });

  it('gives no slots for bad input instead of looping forever', () => {
    expect(viewingSlots('09:00', '18:00', 0)).toEqual([]);
    expect(viewingSlots('09:00', '18:00', -30)).toEqual([]);
    expect(viewingSlots('09:00', '18:00', 'abc')).toEqual([]);
    expect(viewingSlots('09:00', '99:99', 30)).toEqual([]);
    expect(viewingSlots('18:00', '09:00', 30)).toEqual([]);
  });
});
