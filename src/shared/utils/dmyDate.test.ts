import { describe, expect, it } from 'vitest';
import { autoFormatDate, formatDMY, fromISODate, toISODate } from './dmyDate';

describe('dd/mm/yyyy dates', () => {
  it('formats a moment, in a time zone when given', () => {
    expect(formatDMY(new Date(2026, 10, 5, 12))).toBe('05/11/2026');
    expect(formatDMY('2026-11-21T23:30:00Z', 'Europe/Belgrade')).toBe('22/11/2026');
    expect(formatDMY('not a date')).toBe('');
  });
  it('converts to and from ISO, rejecting impossible dates', () => {
    expect(fromISODate('2026-11-21')).toBe('21/11/2026');
    expect(toISODate('21/11/2026')).toBe('2026-11-21');
    expect(toISODate('1/2/2027')).toBe('2027-02-01');
    expect(toISODate('31/02/2027')).toBe('');
    expect(toISODate('2026-11-21')).toBe('');
    expect(fromISODate('nope')).toBe('');
  });
  it('adds the slashes while typing', () => {
    expect(autoFormatDate('2')).toBe('2');
    expect(autoFormatDate('211')).toBe('21/1');
    expect(autoFormatDate('21112026')).toBe('21/11/2026');
    expect(autoFormatDate('21a11-2026999')).toBe('21/11/2026');
  });
  it('refuses digits that cannot make a real date', () => {
    // The reported case, typed key by key: "82/20/272" can't happen — 8 can
    // only be day 08 and 2 only month 02, so the same keys give a real date.
    expect(autoFormatDate('8220272')).toBe('08/02/2027');
    expect(autoFormatDate('82')).toBe('08/02');
    expect(autoFormatDate('45')).toBe('04/05');
    expect(autoFormatDate('3215')).toBe('3');
    expect(autoFormatDate('0012')).toBe('0');
    expect(autoFormatDate('1213')).toBe('12/1');
    expect(autoFormatDate('3104')).toBe('31/0');
    expect(autoFormatDate('3002')).toBe('30/0');
    expect(autoFormatDate('29022028')).toBe('29/02/2028');
    expect(autoFormatDate('01010272')).toBe('01/01');
    expect(autoFormatDate('-1/-1/2026')).toBe('11/02');
  });
  it('pads a first digit that can only start one day or month', () => {
    expect(autoFormatDate('5')).toBe('05');
    expect(autoFormatDate('053')).toBe('05/03');
  });
});
