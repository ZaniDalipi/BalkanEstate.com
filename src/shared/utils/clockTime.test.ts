import { describe, expect, it } from 'vitest';
import { autoFormatTime, clockMinutes, completeTime, viewingSlots } from './clockTime';

describe('24-hour clock times', () => {
  it('adds the colon while typing', () => {
    expect(autoFormatTime('1')).toBe('1');
    expect(autoFormatTime('14')).toBe('14');
    expect(autoFormatTime('143')).toBe('14:3');
    expect(autoFormatTime('1430')).toBe('14:30');
    expect(autoFormatTime('14:30')).toBe('14:30');
  });

  it('refuses hours past 23, minutes past 59, minus signs and letters', () => {
    expect(autoFormatTime('25')).toBe('2');
    expect(autoFormatTime('2400')).toBe('2');
    expect(autoFormatTime('1260')).toBe('12');
    expect(autoFormatTime('-5')).toBe('05');
    expect(autoFormatTime('ab12cd')).toBe('12');
    expect(autoFormatTime('99:99')).toBe('09');
  });

  it('reads a first digit 3–9 as that hour', () => {
    expect(autoFormatTime('7')).toBe('07');
    expect(autoFormatTime('730')).toBe('07:30');
  });

  it('finishes a half-typed time', () => {
    expect(completeTime('9')).toBe('09:00');
    expect(completeTime('14')).toBe('14:00');
    expect(completeTime('14:3')).toBe('14:30');
    expect(completeTime('14:30')).toBe('14:30');
    expect(completeTime('')).toBe('');
  });

  it('reads only real times', () => {
    expect(clockMinutes('23:59')).toBe(1439);
    expect(clockMinutes('24:00')).toBeNull();
    expect(clockMinutes('9:00')).toBeNull();
  });

  it('lists viewing slots and never loops on a bad length', () => {
    expect(viewingSlots('09:00', '10:00', 30)).toEqual(['09:00', '09:30']);
    expect(viewingSlots('09:00', '10:00', 0)).toEqual([]);
    expect(viewingSlots('09:00', '10:00', -15)).toEqual([]);
    expect(viewingSlots('10:00', '09:00', 30)).toEqual([]);
  });
});
