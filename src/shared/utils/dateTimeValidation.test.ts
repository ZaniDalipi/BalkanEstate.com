import { describe, expect, it } from 'vitest';
import { digitsOnly, validateClockTime, validateDmyDate } from './validation';

describe('validateDmyDate', () => {
  const now = new Date(2026, 11, 7, 15, 0);
  const max = new Date(2027, 5, 5);

  it('accepts empty (optional) and a real date in range', () => {
    expect(validateDmyDate('')).toEqual({ isValid: true });
    expect(validateDmyDate('24/12/2026', { min: now, max })).toEqual({ isValid: true });
    expect(validateDmyDate('07/12/2026', { min: now })).toEqual({ isValid: true }); // today counts
  });

  it('names what is wrong', () => {
    expect(validateDmyDate('24/12').code).toBe('dateIncomplete');
    expect(validateDmyDate('31/04/2027').code).toBe('dateNotReal');
    expect(validateDmyDate('29/02/2027').code).toBe('dateNotReal');
    expect(validateDmyDate('82/20/2726').code).toBe('dateNotReal');
    expect(validateDmyDate('06/12/2026', { min: now })).toMatchObject({ code: 'dateTooEarly', params: { date: '07/12/2026' } });
    expect(validateDmyDate('06/06/2027', { max })).toMatchObject({ code: 'dateTooLate', params: { date: '05/06/2027' } });
  });
});

describe('validateClockTime', () => {
  it('accepts 00:00–23:59 only', () => {
    expect(validateClockTime('00:00').isValid).toBe(true);
    expect(validateClockTime('23:59').isValid).toBe(true);
    expect(validateClockTime('').isValid).toBe(true);
    for (const bad of ['24:00', '12:60', '-1:00', '9:00', '12', 'noon']) {
      expect(validateClockTime(bad)).toMatchObject({ isValid: false, code: 'timeInvalid' });
    }
  });
});

describe('whole numbers', () => {
  it('keeps digits only — no minus, decimals or exponent', () => {
    expect(digitsOnly('-12', 3)).toBe('12');
    expect(digitsOnly('1e3', 3)).toBe('13');
    expect(digitsOnly('2.5', 3)).toBe('25');
    expect(digitsOnly('123456', 3)).toBe('123');
  });
});
