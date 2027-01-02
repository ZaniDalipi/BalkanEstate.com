import { execSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { formatDMYTime, toLocalMoment } from './dateText';
import { toIntlLocale } from './intlLocale';
import { placePopover } from './popoverPlace';

describe('dates are day, month, year', () => {
  it.each(['en', 'sq', 'bs', 'hr', 'me', 'sr', 'mk', 'bg', 'el', 'ro', undefined])('in %s, short and in words', (lang) => {
    const date = new Date(2027, 0, 16);
    for (const month of ['numeric', 'short', 'long'] as const) {
      expect(date.toLocaleDateString(toIntlLocale(lang), { day: 'numeric', month, year: 'numeric' })).toMatch(/^16\D.*2027/);
    }
  });

  it('writes a moment, and hands it to a date and time field', () => {
    const moment = new Date(2027, 0, 6, 9, 5);
    expect(formatDMYTime(moment)).toBe('06/01/2027, 09:05');
    expect(toLocalMoment(moment.toISOString())).toBe('2027-01-06T09:05');
    expect(toLocalMoment(undefined)).toBe('');
    expect(formatDMYTime('nonsense')).toBe('');
  });

  it('nowhere leaves the order to the browser', () => {
    const left = execSync(
      String.raw`grep -rnE "toLocaleDateString\((\)|undefined|'en-US'|i18n)|type=\"(date|datetime-local)\"" src components --include=*.ts --include=*.tsx | grep -vE "\.test\.|//|\* " || true`,
    ).toString();
    expect(left).toBe('');
  });
});

describe('a calendar next to its field', () => {
  const panel = { width: 320, height: 380 };
  it('goes under it, above it when there is no room, and stays on the screen', () => {
    expect(placePopover({ left: 100, top: 100, bottom: 144 }, panel, { width: 1200, height: 800 })).toEqual({ left: 100, top: 148, width: 320 });
    expect(placePopover({ left: 100, top: 600, bottom: 644 }, panel, { width: 1200, height: 800 }).top).toBe(216);
    expect(placePopover({ left: 200, top: 200, bottom: 244 }, panel, { width: 320, height: 500 })).toEqual({ left: 8, top: 112, width: 304 });
  });
});
