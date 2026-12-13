/**
 * Clock times are stored as "hh:mm" on a 24-hour clock, 00:00–23:59.
 * Older listings may hold "9:00", so one-digit hours are read too.
 */
export const CLOCK_TIME_RE = /^([01]?\d|2[0-3]):([0-5]\d)$/;

/** "09:30" → 570 minutes after midnight, or null unless it is a real time. */
export function clockMinutes(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const m = CLOCK_TIME_RE.exec(value.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** For Mongoose `validate`: empty (not set) or a real time. */
export const isOptionalClockTime = (value: unknown): boolean =>
  value == null || value === '' || clockMinutes(value) !== null;

export const CLOCK_TIME_MESSAGE = 'Enter the time as hh:mm, from 00:00 to 23:59';

/** Viewing slots: between these lengths, so a slot list stays finite and useful. */
export const MIN_SLOT_MINUTES = 10;
export const MAX_SLOT_MINUTES = 240;

/**
 * The viewing slots from `startTime` to `endTime`, `durationMinutes` apart.
 * Bad input gives no slots — never an endless loop (a 0 or negative length
 * used to spin forever) and never a slot past midnight.
 */
export function viewingSlots(startTime: unknown, endTime: unknown, durationMinutes: unknown): string[] {
  const start = clockMinutes(startTime);
  const end = clockMinutes(endTime);
  const step = Number(durationMinutes);
  if (start === null || end === null || !Number.isInteger(step) || step < MIN_SLOT_MINUTES || step > MAX_SLOT_MINUTES) return [];
  const slots: string[] = [];
  for (let m = start; m + step <= end; m += step) {
    slots.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }
  return slots;
}
