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
