/** Dates on a credential: how they read, whether it has expired, how long it has left; DD/MM/YYYY input. */

const DAY_MS = 1000 * 60 * 60 * 24;

/** "5 Mar 2024" in the reader's language; empty when there is no date or it can't be read. */
export const formatCredentialDate = (dateStr: string | undefined, locale = 'en'): string => {
  if (!dateStr) return '';
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return '';
  }
};

export const isExpired = (expiryDate: string | undefined, now: Date = new Date()): boolean => {
  if (!expiryDate) return false;
  return new Date(expiryDate) < now;
};

/** How long a credential has left: "12d" within a month, "5mo" within a year, else "2y"; null when expired or open-ended. */
export const timeUntilExpiry = (expiryDate: string | undefined, now: Date = new Date()): string | null => {
  if (!expiryDate) return null;
  const expiry = new Date(expiryDate);
  if (isNaN(expiry.getTime()) || expiry < now) return null;
  const diffDays = Math.ceil((expiry.getTime() - now.getTime()) / DAY_MS);
  if (diffDays <= 30) return `${diffDays}d`;
  if (diffDays <= 365) return `${Math.floor(diffDays / 30)}mo`;
  return `${Math.floor(diffDays / 365)}y`;
};

/** A real calendar day written DD/MM/YYYY, between 1900 and 2100. */
export const isValidDMY = (dmy: string): boolean => {
  if (!dmy || dmy.length !== 10) return false;
  const [d, m, y] = dmy.split('/');
  const day = parseInt(d, 10);
  const month = parseInt(m, 10);
  const year = parseInt(y, 10);
  if (isNaN(day) || isNaN(month) || isNaN(year) || year < 1900 || year > 2100) return false;
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};

/** Where the caret goes in the formatted date so it stays after the same number of digits as before. */
export const caretAfterDigits = (formatted: string, digitsBefore: number): number => {
  if (digitsBefore === 0) return 0;
  let count = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i]) && ++count === digitsBefore) return i + 1;
  }
  return formatted.length;
};
