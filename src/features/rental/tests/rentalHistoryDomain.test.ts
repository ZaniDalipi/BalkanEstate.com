import { describe, expect, it } from 'vitest';
import type { Property } from '@/src/shared/types';
import {
  entryDuration, entryIncome, groupByYear, historyDateLocale, historyEntries, historyEntryPayload,
  historyFormComplete, monthlyRentOf, yearsNewestFirst, EMPTY_HISTORY_FORM,
} from '../domain/rentalHistory';

const at = (iso: string) => new Date(iso).getTime();
const NOW = at('2026-06-15T12:00:00');

describe('rentalHistory domain', () => {
  it('turns weekly and daily rent into a month', () => {
    expect(monthlyRentOf({ price: 100, rentPeriod: 'weekly' } as Property)).toBeCloseTo(433);
    expect(monthlyRentOf({ price: 10, rentPeriod: 'daily' } as Property)).toBe(300);
    expect(monthlyRentOf({ price: 500 } as Property)).toBe(500);
  });

  it('adds the current let and sorts newest first', () => {
    const entries = historyEntries({
      status: 'rented', rentedAt: at('2026-01-01T12:00:00'), price: 600,
      rentalHistory: [{ _id: 'a', startDate: at('2024-01-01T12:00:00'), endDate: at('2024-06-01T12:00:00'), monthlyRent: 400 }],
    } as unknown as Property, NOW);
    expect(entries.map(e => e._id)).toEqual(['current', 'a']);
    expect(entries[0]).toMatchObject({ endDate: NOW, monthlyRent: 600, isCurrent: true });
    expect(yearsNewestFirst(groupByYear(entries))).toEqual([2026, 2024]);
  });

  it('counts whole calendar months, at least one, and runs an open let until now', () => {
    const e = { _id: 'x', startDate: at('2024-01-15T12:00:00'), endDate: at('2024-03-14T12:00:00'), monthlyRent: 100 };
    expect(entryIncome(e, undefined, NOW)).toBe(100);
    expect(entryIncome({ ...e, endDate: at('2024-03-15T12:00:00') }, undefined, NOW)).toBe(200);
    const open = { ...e, startDate: at('2026-04-15T12:00:00'), isCurrent: true };
    expect(entryIncome(open, undefined, NOW)).toBe(200);
  });

  it('gives short lets in days and longer ones in months', () => {
    const e = { _id: 'x', startDate: at('2024-01-01T12:00:00'), endDate: at('2024-01-21T12:00:00'), monthlyRent: 1 };
    expect(entryDuration(e, undefined, NOW)).toEqual({ unit: 'days', count: 20 });
    expect(entryDuration({ ...e, endDate: at('2024-07-01T12:00:00') }, undefined, NOW)).toEqual({ unit: 'months', count: 6 });
  });

  it('builds the add request and knows when the form is complete', () => {
    const f = { ...EMPTY_HISTORY_FORM, startDate: '2024-01-01', endDate: '2024-02-01', monthlyRent: '450' };
    expect(historyFormComplete(EMPTY_HISTORY_FORM)).toBe(false);
    expect(historyFormComplete(f)).toBe(true);
    expect(historyEntryPayload(f)).toEqual({ startDate: '2024-01-01', endDate: '2024-02-01', monthlyRent: 450, tenantName: undefined, notes: undefined });
  });

  it('maps the date locale', () => {
    expect(historyDateLocale('me')).toBe('sr-Latn-ME');
    expect(historyDateLocale('sq')).toBe('sq-AL');
    expect(historyDateLocale('hr')).toBe('hr');
  });
});
