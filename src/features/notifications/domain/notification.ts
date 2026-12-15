/** Extra fields a notification may carry (what it is about, where it leads). */
export interface NotificationData {
  propertyId?: string;
  propertyTitle?: string;
  previousPrice?: number;
  newPrice?: number;
  conversationId?: string;
  agencyId?: string;
  agencySlug?: string;
  agencyName?: string;
  actionUrl?: string;
  actionLabel?: string;
  /** Shown in the reader's language when set (see notificationText). */
  textKey?: string;
  textParams?: Record<string, string | number>;
  [key: string]: unknown;
}

/** A notification as the API sends it. */
export interface AppNotification {
  _id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  data?: NotificationData;
}

/** An unread "your listing limit was raised": the account must be reloaded to show it. */
export const accountRefreshNotice = (list: AppNotification[]): AppNotification | undefined =>
  list.find(n => !n.isRead && n.type === 'listing_limit_increased');

/** A notification pushed live goes on top, once. */
export const withPushed = (list: AppNotification[], pushed: AppNotification): AppNotification[] =>
  list.some(n => n._id === pushed._id) ? list : [pushed, ...list];

export const markedRead = (list: AppNotification[], id: string): AppNotification[] =>
  list.map(n => (n._id === id ? { ...n, isRead: true } : n));

export const allRead = (list: AppNotification[]): AppNotification[] => list.map(n => ({ ...n, isRead: true }));

/** The badge text: the count, capped at 99+. */
export const badgeText = (count: number): string => (count > 99 ? '99+' : String(count));

/** How long ago, in the unit the list shows: under a week counts, older shows the date. */
export type RelativeAge =
  | { unit: 'justNow' }
  | { unit: 'minutes' | 'hours' | 'days'; count: number }
  | { unit: 'date'; date: Date };

export function relativeAge(createdAt: string, now: Date): RelativeAge {
  const date = new Date(createdAt);
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (minutes < 1) return { unit: 'justNow' };
  if (minutes < 60) return { unit: 'minutes', count: minutes };
  if (hours < 24) return { unit: 'hours', count: hours };
  if (days < 7) return { unit: 'days', count: days };
  return { unit: 'date', date };
}
