/**
 * Dates on BalkanEstate are written dd/mm/yyyy, everywhere. These helpers
 * format, parse and type-ahead that format; they are pure and unit-tested.
 */

const pad = (n: number) => String(n).padStart(2, '0');

/** A moment → "21/11/2026", in `timeZone` when given (else the viewer's clock). */
export function formatDMY(date: Date | string | number, timeZone?: string): string {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '';
  if (!timeZone) return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
  const parts = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('day')}/${get('month')}/${get('year')}`;
}

/** "2026-11-21" → "21/11/2026" ('' when not a date). */
export const fromISODate = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
};

/** "21/11/2026" → "2026-11-21" ('' unless it is a real calendar date). */
export const toISODate = (dmy: string): string => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec((dmy ?? '').trim());
  if (!m) return '';
  const [day, month, year] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(year, month - 1, day);
  // Rejects 31/02 and the like, which Date would roll into March.
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return '';
  return `${year}-${pad(month)}-${pad(day)}`;
};

/** Days in a month when the year is not known yet (February may be a leap one). */
const MAX_DAY_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/**
 * The digits to append for `digit` typed at position `digits.length` of
 * ddmmyyyy, or null when no real date can start that way. A first digit that
 * can only begin one number (day 4–9, month 2–9) gets its leading 0.
 * Years run 1900–2099.
 */
function acceptDateDigit(digits: string, digit: string): string | null {
  const n = Number(digit);
  switch (digits.length) {
    case 0: return n <= 3 ? digit : `0${digit}`;
    case 1: {
      const day = Number(digits[0]) * 10 + n;
      return day >= 1 && day <= 31 ? digit : null;
    }
    case 2: return n <= 1 ? digit : `0${digit}`;
    case 3: {
      const month = Number(digits[2]) * 10 + n;
      if (month < 1 || month > 12) return null;
      return Number(digits.slice(0, 2)) <= MAX_DAY_IN_MONTH[month - 1] ? digit : null;
    }
    case 4: return n === 1 || n === 2 ? digit : null;
    case 5: return (digits[4] === '1' && n === 9) || (digits[4] === '2' && n === 0) ? digit : null;
    default: return digits.length < 8 ? digit : null;
  }
}

/**
 * Typing help: digits only, slashes added → "21/11/2026". A digit that would
 * make an impossible date (day 45, month 13, 31/04, year 0123) is refused,
 * and so is everything typed or pasted after it.
 */
export const autoFormatDate = (value: string): string => {
  let digits = '';
  for (const ch of (value ?? '').replace(/\D/g, '')) {
    const next = acceptDateDigit(digits, ch);
    if (next === null) break;
    digits = (digits + next).slice(0, 8);
    if (digits.length === 8) break;
  }
  if (digits.length > 4) return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  if (digits.length > 2) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return digits;
};

/** Local wall-clock date + time → Date, or null when either is malformed. */
export function localDateTime(date: string, time: string): Date | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!d || !t) return null;
  const out = new Date(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(t[1]), Number(t[2]));
  return Number.isNaN(out.getTime()) ? null : out;
}
