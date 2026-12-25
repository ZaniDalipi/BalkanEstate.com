/**
 * The life of an online order.
 *
 *   created ─► pending ─► paid ─► fulfilled ─► refunded
 *      │          │         └───► review ───► fulfilled | refunded | dismissed
 *      └──────────┴─► failed | expired        (a late payment still leads to paid or review)
 */

export const ORDER_STATUSES = [
  'created', 'pending', 'paid', 'fulfilled', 'failed', 'expired', 'review', 'refunded', 'dismissed',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

const NEXT: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  created: ['pending', 'paid', 'review', 'failed', 'expired'],
  pending: ['paid', 'review', 'failed', 'expired'],
  failed: ['pending', 'paid', 'review'], // the same checkout page can be paid at the second try
  expired: ['pending', 'paid', 'review'],
  paid: ['fulfilled', 'review'],
  review: ['fulfilled', 'refunded', 'dismissed'],
  fulfilled: ['refunded'],
  refunded: [],
  dismissed: [],
};

export const canMove = (from: OrderStatus, to: OrderStatus): boolean => NEXT[from].includes(to);
/** Every state from which `to` can be reached: the condition of the atomic update. */
export const statesBefore = (to: OrderStatus): OrderStatus[] => ORDER_STATUSES.filter((from) => canMove(from, to));
