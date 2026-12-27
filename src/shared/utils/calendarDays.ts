/** Days on a calendar, as yyyy-mm-dd: they sort as text, and no clock or time zone can shift them. Weeks start on Monday. */

const pad = (n: number, length = 2) => String(n).padStart(length, '0');

export const isoDay = (date: Date): string => `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const parts = (day: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return { year, month: month - 1, date };
};

export const addDays = (day: string, count: number): string => {
  const { year, month, date } = parts(day);
  return isoDay(new Date(year, month, date + count));
};

/** The same day `count` months on, or that month's last day when it is shorter. */
export const addMonths = (day: string, count: number): string => {
  const { year, month, date } = parts(day);
  const last = new Date(year, month + count + 1, 0).getDate();
  return isoDay(new Date(year, month + count, Math.min(date, last)));
};

export const clampDay = (day: string, min: string, max: string): string => {
  if (day < min) return min;
  return day > max ? max : day;
};

export const isSameMonth = (a: string, b: string): boolean => a.slice(0, 7) === b.slice(0, 7);

/** 0 for Monday to 6 for Sunday. */
export const weekdayOf = (day: string): number => {
  const { year, month, date } = parts(day);
  return (new Date(year, month, date).getDay() + 6) % 7;
};

export const monthOf = (day: string): { year: number; month: number } => {
  const { year, month } = parts(day);
  return { year, month };
};

/** The weeks of the month `day` is in, Monday first; null where a week reaches into another month. */
export function weeksOf(day: string): (string | null)[][] {
  const { year, month } = parts(day);
  const first = isoDay(new Date(year, month, 1));
  const length = new Date(year, month + 1, 0).getDate();
  const cells = [...Array<null>(weekdayOf(first)).fill(null), ...Array.from({ length }, (_, i) => addDays(first, i))];
  return Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, i) => cells[week * 7 + i] ?? null));
}

/** Where a key takes the reader from `day`; null for a key that does not move. */
export function dayAfterKey(day: string, key: string): string | null {
  switch (key) {
    case 'ArrowLeft': return addDays(day, -1);
    case 'ArrowRight': return addDays(day, 1);
    case 'ArrowUp': return addDays(day, -7);
    case 'ArrowDown': return addDays(day, 7);
    case 'Home': return addDays(day, -weekdayOf(day));
    case 'End': return addDays(day, 6 - weekdayOf(day));
    case 'PageUp': return addMonths(day, -1);
    case 'PageDown': return addMonths(day, 1);
    default: return null;
  }
}
