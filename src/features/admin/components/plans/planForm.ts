/** The rules of the plan part of the user editor, without any screen. */

export interface PlanProduct {
  productId: string;
  name: string;
  type?: string;
  tier?: string;
  billingPeriod?: string;
  isActive: boolean;
}

export interface PlanHolder {
  isSubscribed?: boolean;
  subscriptionPlan?: string;
  subscriptionStartedAt?: string;
  subscriptionExpiresAt?: string;
  subscription?: { tier?: string };
}

/** Dates as the date fields hold them: YYYY-MM-DD, or empty. */
export interface PlanDraft { plan: string; start: string; expires: string }
export interface PlanOption { id: string; label: string }
export type PlanProblem = 'noPlan' | 'noExpiry' | 'expiryPassed' | 'expiryBeforeStart' | 'startInFuture' | 'tooLong';
/** `unfinished`: the account carries a plan's name, but the person does not have the plan. */
export type PlanState = 'none' | 'active' | 'ended' | 'unfinished';

const PLAN_TIERS = ['pro', 'agency', 'buyer'];
export const LONGEST_YEARS = 10;

export const dayOf = (value?: string | Date): string => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date.toISOString().slice(0, 10) : '';
};

/** The plans that can be given: promotions, agency featuring and passes are products too, but no plans. */
export const planOptions = (products: readonly PlanProduct[]): PlanOption[] => {
  const plans = products.filter((product) =>
    product.isActive
    && (product.type ?? 'subscription') === 'subscription'
    && ['monthly', 'yearly'].includes(product.billingPeriod ?? 'monthly')
    && (product.tier === undefined || PLAN_TIERS.includes(product.tier))
    && !product.productId.startsWith('featured_agency_'));
  return plans.map(({ productId, name }) => ({
    id: productId,
    label: plans.some((other) => other.productId !== productId && other.name === name) ? `${name} (${productId})` : name,
  }));
};

export const draftOf = (user: PlanHolder | null): PlanDraft => ({
  plan: user?.subscriptionPlan && user.subscriptionPlan !== 'free' ? user.subscriptionPlan : '',
  start: dayOf(user?.subscriptionStartedAt),
  expires: dayOf(user?.subscriptionExpiresAt),
});

export const isSameDraft = (a: PlanDraft, b: PlanDraft): boolean => a.plan === b.plan && a.start === b.start && a.expires === b.expires;

export const planStateOf = (user: PlanHolder | null, now = new Date()): PlanState => {
  if (!user?.isSubscribed) return 'none';
  if (!user.subscriptionExpiresAt || new Date(user.subscriptionExpiresAt) <= now) return 'ended';
  return !user.subscription?.tier || user.subscription.tier === 'free' ? 'unfinished' : 'active';
};

/** The last day counts in full. */
export const endOfDay = (day: string): string => new Date(`${day}T23:59:59.999Z`).toISOString();

/** One paid period from today, the usual length of a plan. */
export const usualExpiry = (billingPeriod: string | undefined, now = new Date()): string => {
  const end = new Date(now);
  const day = end.getUTCDate();
  end.setUTCMonth(end.getUTCMonth() + (billingPeriod === 'yearly' ? 12 : 1));
  if (end.getUTCDate() !== day) end.setUTCDate(0);
  return dayOf(end);
};

export const problemWith = ({ plan, start, expires }: PlanDraft, now = new Date()): PlanProblem | null => {
  const today = dayOf(now);
  if (!plan) return 'noPlan';
  if (!expires) return 'noExpiry';
  if (start && start > today) return 'startInFuture';
  if (expires < today) return 'expiryPassed';
  if (start && expires < start) return 'expiryBeforeStart';
  const latest = new Date(now);
  latest.setUTCFullYear(latest.getUTCFullYear() + LONGEST_YEARS);
  return expires > dayOf(latest) ? 'tooLong' : null;
};

/** Which field a problem belongs to, so the message stands next to it. */
export const fieldOf = (problem: PlanProblem): keyof PlanDraft =>
  problem === 'noPlan' ? 'plan' : problem === 'startInFuture' ? 'start' : 'expires';
