const MS_PER_DAY = 86_400_000;

/** Whole days since the date (0 for a date still ahead). */
export function daysSince(dateStr: string, now: number): number {
  const ms = now - new Date(dateStr).getTime();
  return ms < 0 ? 0 : Math.floor(ms / MS_PER_DAY);
}

/**
 * Which showing of the "expired" dialog is due, or null. It is shown at most
 * three times: the first time after expiry, again from day 3, a last time from
 * day 7.
 */
export function expiredDialogPhase(timesShown: number, days: number): 1 | 2 | 3 | null {
  if (timesShown >= 3) return null;
  if (timesShown === 0) return 1;
  if (timesShown === 1) return days >= 3 ? 2 : null;
  if (timesShown === 2) return days >= 7 ? 3 : null;
  return null;
}
