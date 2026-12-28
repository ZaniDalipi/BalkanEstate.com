import type { User } from '@/types';

/** Which plan somebody has, for the buttons of the pricing page: no plan is bought twice, and none for less. */

type PlanUser = Pick<User, 'subscription' | 'subscriptionStatus' | 'subscriptionPlan' | 'subscriptionExpiresAt'>;
export type PlanLevel = 0 | 1 | 2 | 3;
export const PLAN_LEVEL = { none: 0, monthly: 1, yearly: 2, agency: 3 } as const;

const RUNNING = ['active', 'trial', 'grace'];

const runs = ({ subscription, subscriptionStatus, subscriptionExpiresAt }: PlanUser, now: Date): boolean => {
  // A cancelled plan can be bought again, also while it still runs
  if (subscriptionStatus === 'canceled' || subscriptionStatus === 'expired') return false;
  const until = subscription?.expiresAt || subscriptionExpiresAt;
  if (until && new Date(until) < now && subscriptionStatus !== 'grace') return false;
  return RUNNING.includes(subscriptionStatus ?? '') || RUNNING.includes(subscription?.status ?? '');
};

const planOf = ({ subscription, subscriptionPlan }: PlanUser): string => (subscription?.plan || subscriptionPlan || '').toLowerCase();

/**
 * The plan somebody bought themselves. An agent with an agency's code bought
 * none: Pro gives them more private listings and frees their seat.
 */
export const currentPlanLevel = (user: PlanUser | null | undefined, now = new Date()): PlanLevel => {
  if (!user || !runs(user, now)) return PLAN_LEVEL.none;
  const plan = planOf(user);
  const tier: string = user.subscription?.tier ?? '';
  if (tier === 'agency_agent' || plan.includes('agency_agent') || plan.includes('buyer')) return PLAN_LEVEL.none;
  if (tier === 'agency_owner' || plan.includes('enterprise') || plan.includes('agency')) return PLAN_LEVEL.agency;
  if (plan.includes('yearly')) return PLAN_LEVEL.yearly;
  return plan.includes('monthly') ? PLAN_LEVEL.monthly : PLAN_LEVEL.none;
};

/** What a product of the pricing page is; 0 is a plan for buyers. */
export const productLevel = (productId: string): PlanLevel => {
  const id = productId.toLowerCase();
  if (id.includes('buyer')) return PLAN_LEVEL.none;
  if (id.includes('enterprise') || id.includes('agency')) return PLAN_LEVEL.agency;
  if (id.includes('yearly')) return PLAN_LEVEL.yearly;
  return id.includes('monthly') ? PLAN_LEVEL.monthly : PLAN_LEVEL.none;
};

export const isCurrentPlan = (user: PlanUser | null | undefined, productId: string, now = new Date()): boolean => {
  if (!user) return false;
  if (productId.toLowerCase().includes('buyer')) return runs(user, now) && planOf(user).includes('buyer');
  const level = productLevel(productId);
  return level > PLAN_LEVEL.none && level === currentPlanLevel(user, now);
};

/** The plan they have, or a smaller one. */
export const cannotBuy = (user: PlanUser | null | undefined, productId: string, now = new Date()): boolean => {
  const level = productLevel(productId);
  return level > PLAN_LEVEL.none ? level <= currentPlanLevel(user, now) : isCurrentPlan(user, productId, now);
};
