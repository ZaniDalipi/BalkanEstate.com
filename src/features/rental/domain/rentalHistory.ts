/**
 * Rental history rules: the current let as an entry, grouping by year, income and duration
 * per period, and the money format. Pure: the caller passes "now".
 */
import type { Property, RentalHistoryEntry } from '@/src/shared/types';

export type HistoryEntry = RentalHistoryEntry & { isCurrent?: boolean };

const DAY_MS = 1000 * 60 * 60 * 24;

/** Rent as a month: weekly × 4.33, daily × 30. */
export const monthlyRentOf = (property: Pick<Property, 'price' | 'rentPeriod'>): number =>
  property.rentPeriod === 'weekly' ? property.price * 4.33
    : property.rentPeriod === 'daily' ? property.price * 30
    : property.price;

/** Past entries plus the current let (if rented), newest first. */
export const historyEntries = (property: Property, now: number): HistoryEntry[] => {
  const entries: HistoryEntry[] = [...(property.rentalHistory || [])];
  if (property.status === 'rented' && property.rentedAt) {
    entries.push({
      _id: 'current',
      startDate: property.rentedAt,
      endDate: property.rentedUntil || now,
      monthlyRent: monthlyRentOf(property),
      isCurrent: true,
    });
  }
  return entries.sort((a, b) => b.startDate - a.startDate);
};

export const groupByYear = (entries: HistoryEntry[]): Record<number, HistoryEntry[]> => {
  const grouped: Record<number, HistoryEntry[]> = {};
  for (const entry of entries) {
    const year = new Date(entry.startDate).getFullYear();
    if (!grouped[year]) grouped[year] = [];
    grouped[year].push(entry);
  }
  return grouped;
};

export const yearsNewestFirst = (grouped: Record<number, HistoryEntry[]>): number[] =>
  Object.keys(grouped).map(Number).sort((a, b) => b - a);

/** An open-ended current let runs until now. */
export const isOngoing = (entry: HistoryEntry, rentedUntil: number | undefined): boolean =>
  Boolean(entry.isCurrent && !rentedUntil);

const entryEnd = (entry: HistoryEntry, rentedUntil: number | undefined, now: number): Date =>
  isOngoing(entry, rentedUntil) ? new Date(now) : new Date(entry.endDate);

/** Rent × whole months let (calendar months, at least one). */
export const entryIncome = (entry: HistoryEntry, rentedUntil: number | undefined, now: number): number => {
  const start = new Date(entry.startDate);
  const end = entryEnd(entry, rentedUntil, now);
  const months = Math.max(0, (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + (end.getDate() >= start.getDate() ? 0 : -1)) || 1;
  return entry.monthlyRent * months;
};

/** Under 31 days in days, otherwise in months of 30.44 days. */
export const entryDuration = (
  entry: HistoryEntry, rentedUntil: number | undefined, now: number,
): { unit: 'days' | 'months'; count: number } => {
  const start = new Date(entry.startDate);
  const end = entryEnd(entry, rentedUntil, now);
  const totalDays = Math.round((end.getTime() - start.getTime()) / DAY_MS);
  if (totalDays < 31) return { unit: 'days', count: totalDays };
  return { unit: 'months', count: Math.round(totalDays / 30.44) };
};

export const totalIncome = (entries: HistoryEntry[], rentedUntil: number | undefined, now: number): number =>
  entries.reduce((sum, e) => sum + entryIncome(e, rentedUntil, now), 0);

export const averageMonthlyRent = (entries: HistoryEntry[]): number =>
  entries.reduce((s, e) => s + e.monthlyRent, 0) / entries.length;

/** Date locale for the app language (Montenegrin and Albanian need a region). */
export const historyDateLocale = (language: string): string =>
  language === 'me' ? 'sr-Latn-ME' : language === 'sq' ? 'sq-AL' : language;

/** Symbol then a whole number with de-DE grouping (open item: not the user's locale). */
export const formatHistoryMoney = (symbol: string, n: number): string =>
  `${symbol}${new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 }).format(n)}`;

export interface HistoryForm { startDate: string; endDate: string; monthlyRent: string; tenantName: string; notes: string }

export const EMPTY_HISTORY_FORM: HistoryForm = { startDate: '', endDate: '', monthlyRent: '', tenantName: '', notes: '' };

export const historyFormComplete = (f: HistoryForm): boolean => Boolean(f.startDate && f.endDate && f.monthlyRent);

/** The add-entry request body; empty optional fields are left out. */
export const historyEntryPayload = (f: HistoryForm) => ({
  startDate: f.startDate,
  endDate: f.endDate,
  monthlyRent: Number(f.monthlyRent),
  tenantName: f.tenantName || undefined,
  notes: f.notes || undefined,
});
