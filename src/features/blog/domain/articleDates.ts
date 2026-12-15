/**
 * Dates shown on articles. Always US English, as the blog has always shown them.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Mar 1, 2026" (cards) or "March 1, 2026" (article page); '' when there is no date. */
export const articleDateLabel = (iso: string | undefined, month: 'short' | 'long'): string =>
  iso ? new Date(iso).toLocaleDateString('en-US', { month, day: 'numeric', year: 'numeric' }) : '';

/** "10:00 AM"; '' when there is no date. */
export const articleTimeLabel = (iso: string | undefined): string =>
  iso ? new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '';

/**
 * The "Updated …" date, shown only when the article was edited more than a day
 * after it was published (same-day typo fixes don't count). Null otherwise.
 */
export const updatedDateLabel = (publishedAt?: string, updatedAt?: string): string | null => {
  if (!publishedAt || !updatedAt) return null;
  return new Date(updatedAt).getTime() - new Date(publishedAt).getTime() > DAY_MS
    ? articleDateLabel(updatedAt, 'long')
    : null;
};
