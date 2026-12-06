import type { Property } from '@/src/shared/types';

const startOfDay = (time: number | string | Date) => {
  const day = new Date(time);
  day.setHours(0, 0, 0, 0);
  return day;
};

/**
 * A rented listing whose end date has fully passed counts as available again: rented
 * until 22 March stays rented on the 22nd and is available on the 23rd.
 */
export function isRentalExpired(property: Pick<Property, 'status' | 'rentedUntil'>, now: number = Date.now()): boolean {
  if (property.status !== 'rented' || !property.rentedUntil) return false;
  return startOfDay(property.rentedUntil) < startOfDay(now);
}

/**
 * Whether a chosen "rented until" date (yyyy-mm-dd) is before today. The form compares
 * with today's UTC date, as the date input does; the save handler compares local days.
 */
export function isRentedUntilInPast(value: string, now: number = Date.now()): boolean {
  return !!value && new Date(value) < new Date(new Date(now).toISOString().split('T')[0]);
}

/** The save handler's check: the chosen day is before today, in local days. */
export function isBeforeToday(value: string, now: number = Date.now()): boolean {
  return startOfDay(value) < startOfDay(now);
}

/** Today as yyyy-mm-dd (UTC), the earliest date the form offers. */
export const todayIso = (now: number = Date.now()) => new Date(now).toISOString().split('T')[0];
