/** What the card reads of an account's subscription. */
export interface CardSubscription { tier?: string; status: string; promotionCoupons?: unknown }

const RUNNING = ['active', 'trial', 'grace', 'canceled', 'pending_cancellation'];

/** The plan to name on the card. One that ended counts as free. */
export const planNameOf = (subscription: CardSubscription | undefined): string =>
  (subscription && RUNNING.includes(subscription.status) ? subscription.tier || 'free' : 'free');

export interface CardCoupons { featured: number; highlighted: number; used: number }

const count = (value: unknown): number => (typeof value === 'number' && value > 0 ? value : 0);

/** Promotion coupons to show, or null when there are none. */
export const couponsOf = (subscription: CardSubscription | undefined): CardCoupons | null => {
  if (planNameOf(subscription) === 'free') return null;
  const { featured, highlighted, used } = (subscription?.promotionCoupons ?? {}) as Record<string, unknown>;
  const coupons = { featured: count(featured), highlighted: count(highlighted), used: count(used) };
  return coupons.featured || coupons.highlighted ? coupons : null;
};
