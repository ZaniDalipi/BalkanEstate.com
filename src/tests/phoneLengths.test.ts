import { describe, expect, it } from 'vitest';
import { ALL_PHONE_COUNTRY_CODES, PHONE_FORMAT_PATTERNS } from '../../constants/phoneCountryCodes';
import { PHONE_MAX_DIGITS, PHONE_MIN_DIGITS, exceededPhoneLimit, missedPhoneMinimum, nationalDigits } from '../shared/phone/phoneLengths';
import { PHONE_MAX_DIGITS as SERVER_MAX_DIGITS, PHONE_MIN_DIGITS as SERVER_MIN_DIGITS, phoneLengthProblem } from '../../backend/src/modules/identity/domain/phoneLengths';

describe('how long a phone number may be', () => {
  it('is known for every country of the list, the same here and on the server', () => {
    expect(ALL_PHONE_COUNTRY_CODES.filter(({ code }) => !(code in PHONE_MAX_DIGITS))).toEqual([]);
    expect(SERVER_MAX_DIGITS).toEqual(PHONE_MAX_DIGITS);
    expect(SERVER_MIN_DIGITS).toEqual(PHONE_MIN_DIGITS);
  });

  it('is never shorter than the example in the field', () => {
    const digits = (code: string): number => PHONE_FORMAT_PATTERNS[code].reduce((sum, group) => sum + group, 0);
    expect(Object.keys(PHONE_FORMAT_PATTERNS).filter((code) => digits(code) > PHONE_MAX_DIGITS[code])).toEqual([]);
  });

  it.each([
    ['+383', '44 123 456', null], ['+383', '044 123 456', null], ['+383', '44 123 4567', 8],
    ['+355', '69 123 4567', null], ['+355', '69 123 45678', 9],
    ['+381', '63 123 45678', null], ['+389', '70 123 4567', 8], ['+30', '694 123 4567', null],
    ['+39', '06 1234 56789', null], ['+999', '123456789012345', null],
  ])('%s %s', (code, typed, limit) => {
    expect(exceededPhoneLimit(code, typed)).toBe(limit);
    expect(phoneLengthProblem(`${code}${typed.replace(/ /g, '')}`)).toEqual(limit === null ? null : expect.stringContaining('more digits'));
  });

  it.each([['+383', '44 10', 8], ['+383', '044 123 45', 8], ['+30', '694 123 456', 10], ['+49', '12345', 6], ['+999', '1234', 6]])('%s %s has too few digits', (code, typed, minimum) => {
    expect(missedPhoneMinimum(code, typed)).toBe(minimum);
    if (code !== '+999') expect(phoneLengthProblem(`${code}${typed.replace(/ /g, '')}`)).toContain('fewer digits');
  });

  it('is never longer than the example in the field', () => {
    const digits = (code: string): number => PHONE_FORMAT_PATTERNS[code].reduce((sum, group) => sum + group, 0);
    expect(Object.keys(PHONE_MIN_DIGITS).filter((code) => digits(code) < PHONE_MIN_DIGITS[code])).toEqual([]);
  });

  it('drops the leading 0, except in Italy', () => {
    expect(nationalDigits('+383', '044 123 456')).toBe('44123456');
    expect(nationalDigits('+39', '06 1234')).toBe('061234');
  });
});
