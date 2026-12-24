/**
 * Clock times on BalkanEstate are written hh:mm on a 24-hour clock
 * (00:00–23:59), everywhere — never AM/PM, whatever the device's locale.
 * Pure helpers to type-ahead and read that format.
 */

/** A complete, real time: 00:00–23:59. */
export const CLOCK_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** The digits to append for `digit` at position `digits.length` of hhmm, or null. */
function acceptTimeDigit(digits: string, digit: string): string | null {
  const n = Number(digit);
  switch (digits.length) {
    case 0: return n <= 2 ? digit : `0${digit}`;
    case 1: return digits[0] === '2' && n > 3 ? null : digit;
    case 2: return n <= 5 ? digit : null;
    case 3: return digit;
    default: return null;
  }
}

/**
 * Typing help: digits only, the colon added → "09:30". An hour past 23 or a
 * minute past 59 can't be typed, and neither can a minus sign or letters; a
 * first digit 3–9 means that hour (7 → 07).
 */
export function autoFormatTime(value: string): string {
  let digits = '';
  for (const ch of (value ?? '').replace(/\D/g, '')) {
    const next = acceptTimeDigit(digits, ch);
    if (next === null) break;
    digits = (digits + next).slice(0, 4);
    if (digits.length === 4) break;
  }
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}

/** "09:30" → 570 minutes after midnight, or null unless it is a real hh:mm time. */
export function clockMinutes(value: string): number | null {
  const m = CLOCK_TIME_RE.exec((value ?? '').trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/**
 * Finish a half-typed time when the field is left: "9" → "09:00",
 * "14" → "14:00", "14:3" → "14:30". Anything else is returned as it is.
 */
export function completeTime(value: string): string {
  const v = (value ?? '').trim();
  if (/^\d$/.test(v)) return `0${v}:00`;
  if (/^\d{2}:?$/.test(v)) return `${v.slice(0, 2)}:00`;
  if (/^\d{2}:\d$/.test(v)) return `${v}0`;
  return v;
}

/**
 * Viewing slots from `startTime` to `endTime`, `durationMinutes` apart.
 * Mirrors backend/src/shared/utils/clockTime.ts: bad input gives no slots, never an
 * endless loop (a 0-minute slot used to freeze the page).
 */
export function viewingSlots(startTime: string, endTime: string, durationMinutes: number): string[] {
  const start = clockMinutes(startTime);
  const end = clockMinutes(endTime);
  if (start === null || end === null || !Number.isInteger(durationMinutes) || durationMinutes < 10 || durationMinutes > 240) return [];
  const slots: string[] = [];
  for (let m = start; m + durationMinutes <= end; m += durationMinutes) {
    slots.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
  }
  return slots;
}
