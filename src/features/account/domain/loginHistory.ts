/** One sign-in attempt as the login history lists it. */
export interface LoginEntry {
  timestamp: string | Date;
  success: boolean;
  ipAddress?: string;
  userAgent?: string;
  failureReason?: string;
}

/** How many entries show before "show all". */
export const LOGIN_HISTORY_PREVIEW = 5;

/** e.g. "Jan 5, 2026, 09:30 AM". */
export const formatLoginTime = (timestamp: string | Date): string => new Date(timestamp).toLocaleString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

/**
 * The browser named in a user agent, or null when there is none ('unknown')
 * or it isn't one we name ('other'). Chrome is checked first, so Edge (whose
 * user agent also names Chrome) reads as Chrome: an open item.
 */
export const browserOf = (userAgent: string | undefined): string | 'unknown' | 'other' => {
  if (!userAgent) return 'unknown';
  if (userAgent.includes('Chrome')) return 'Chrome';
  if (userAgent.includes('Firefox')) return 'Firefox';
  if (userAgent.includes('Safari')) return 'Safari';
  if (userAgent.includes('Edge')) return 'Edge';
  return 'other';
};
