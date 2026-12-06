import type { Message } from './message';

const DAY_MS = 1000 * 60 * 60 * 24;

/** Whole days since the listing was created (number or ISO string), or null when unknown. */
export function daysListed(createdAt: number | string | undefined, now: number = Date.now()): number | null {
  if (!createdAt) return null;
  const created = typeof createdAt === 'string' ? new Date(createdAt).getTime() : createdAt;
  if (isNaN(created)) return null;
  return Math.floor((now - created) / DAY_MS);
}

/** "Listed today / yesterday / n days, weeks or months ago". */
export function listingAgeMessage(days: number | null): Message | null {
  if (days === null) return null;
  if (days === 0) return { key: 'property:listing.listedToday' };
  if (days === 1) return { key: 'property:listing.listedYesterday' };
  if (days < 7) return { key: 'property:listing.listedDaysAgo', values: { days } };
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return { key: weeks > 1 ? 'property:listing.listedWeeksAgoPlural' : 'property:listing.listedWeeksAgo', values: { weeks } };
  }
  const months = Math.floor(days / 30);
  return { key: months > 1 ? 'property:listing.listedMonthsAgoPlural' : 'property:listing.listedMonthsAgo', values: { months } };
}
