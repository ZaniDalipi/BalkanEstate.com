/** A visitor's request to view a property, as the seller sees it in My Account. */

export type ViewingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';
export type ViewingStatusFilter = ViewingStatus | 'all';
/** What a seller can turn a request into. */
export type ViewingAnswer = Exclude<ViewingStatus, 'pending'>;

export interface ViewingProperty {
  _id: string;
  title?: string;
  propertyType?: string;
  city?: string;
  country?: string;
  address?: string;
  imageUrl?: string;
  price?: number;
  listingType?: string;
}

export interface ViewingRequest {
  id: string;
  property: ViewingProperty;
  visitorName: string;
  visitorEmail: string;
  visitorPhone?: string;
  visitorMessage?: string;
  /** The viewing day, stored as UTC midnight. */
  date: string;
  timeSlot: string;
  status: ViewingStatus;
  cancelledBy?: string;
  cancelReason?: string;
  createdAt: string;
}

export interface ViewingCounts {
  pending: number;
  confirmed: number;
  cancelled: number;
  completed: number;
  total: number;
}

export interface SellerViewings {
  viewings: ViewingRequest[];
  counts: ViewingCounts;
}

export const NO_VIEWING_COUNTS: ViewingCounts = { pending: 0, confirmed: 0, cancelled: 0, completed: 0, total: 0 };

/** The list after a request was answered: the request takes its new status, and the counts follow. */
export const applyViewingAnswer = (
  list: SellerViewings, id: string, status: ViewingAnswer, cancelReason?: string,
): SellerViewings => {
  const before = list.viewings.find(v => v.id === id);
  if (!before) return list;
  const viewings = list.viewings.map(v => (v.id === id
    ? { ...v, status, ...(status === 'cancelled' ? { cancelledBy: 'seller', cancelReason: cancelReason?.trim() } : {}) }
    : v));
  const counts = {
    ...list.counts,
    [before.status]: Math.max(0, list.counts[before.status] - 1),
    [status]: list.counts[status] + 1,
  };
  return { viewings, counts };
};

const DAY_MS = 24 * 60 * 60 * 1000;
const todayUTC = (now: Date) => Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());

/** Whole days from today (UTC) to the viewing day; negative when it has passed. */
export const daysUntilViewing = (date: string, now: Date): number =>
  Math.round((new Date(date).getTime() - todayUTC(now)) / DAY_MS);

export const isPastViewing = (date: string, now: Date): boolean => new Date(date).getTime() < todayUTC(now);

/** How near the viewing day is, for a short label: none beyond a week. */
export type ViewingNearness = { kind: 'past' } | { kind: 'today' } | { kind: 'tomorrow' } | { kind: 'inDays'; count: number } | null;

export const viewingNearness = (date: string, now: Date): ViewingNearness => {
  const days = daysUntilViewing(date, now);
  if (days < 0) return { kind: 'past' };
  if (days === 0) return { kind: 'today' };
  if (days === 1) return { kind: 'tomorrow' };
  if (days <= 7) return { kind: 'inDays', count: days };
  return null;
};

/** The viewing day, e.g. "Mon, Jan 5, 2026" (stored as UTC midnight, so shown in UTC). */
export const formatViewingDay = (date: string): string => new Date(date).toLocaleDateString('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});

export const formatRequestedAt = (date: string): string => new Date(date).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

/** The property's title, or "<type> in <city>" when it has none. */
export const viewingPropertyTitle = (p: ViewingProperty | undefined): string =>
  p?.title || `${p?.propertyType || 'Property'} in ${p?.city || 'Unknown'}`;
