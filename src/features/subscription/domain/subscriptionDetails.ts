import type { ProductValues } from '@/src/shared/utils/featurePlaceholders';
import { FREE_PLAN } from './plans';
import type { Plan, ProductData, SubscriptionData } from './subscriptionTypes';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * The product the subscription stands for. Agency creators always have the
 * enterprise plan, even when their record says agency agent (or free).
 */
export function effectivePlanKey(productId: string | undefined, isEnterpriseTier: boolean | undefined): string {
  const raw = productId || 'free';
  return isEnterpriseTier && (raw === 'agency_agent_yearly' || raw === 'free') ? 'agency_yearly' : raw;
}

/** Yearly plans are told apart by their product id alone. */
export const isYearlyProduct = (productId: string | undefined): boolean => (productId || '').includes('yearly');

export interface SubscriptionDetails {
  daysRemaining: number;
  daysUsed: number;
  totalDays: number;
  usedValue: number;
  remainingValue: number;
  dailyRate: number;
  progressPercent: number;
  currentPlan: Plan;
  currentPlanKey: string;
  isActive: boolean;
  isExpired: boolean;
  isCoupon: boolean;
  autoRenewing: boolean;
  price: number;
  currency: string;
  expirationDate: Date;
  startDate: Date;
  renewalDate: Date;
}

/** Calendar days used and left, the pro-rated value left, and the plan shown. */
export function subscriptionDetails(
  subscription: SubscriptionData,
  plans: Record<string, Plan>,
  isEnterpriseTier: boolean | undefined,
  now: Date,
): SubscriptionDetails {
  const startDate = new Date(subscription.startDate);
  const expirationDate = new Date(subscription.expirationDate);
  const renewalDate = new Date(subscription.renewalDate);

  // Calendar days, so 28-31 day months are counted as they are
  const totalDays = Math.ceil(Math.abs(expirationDate.getTime() - startDate.getTime()) / MS_PER_DAY);
  const daysUsed = Math.max(0, Math.ceil((now.getTime() - startDate.getTime()) / MS_PER_DAY));
  const daysRemaining = Math.max(0, Math.ceil((expirationDate.getTime() - now.getTime()) / MS_PER_DAY));

  const currentPlanKey = effectivePlanKey(subscription.productId, isEnterpriseTier);
  const currentPlan = plans[currentPlanKey] || FREE_PLAN;

  const actualPrice = subscription.price || currentPlan.price;
  const dailyRate = totalDays > 0 ? actualPrice / totalDays : 0;
  const usedValue = dailyRate * Math.min(daysUsed, totalDays);
  const remainingValue = Math.max(0, actualPrice - usedValue);
  const progressPercent = totalDays > 0 ? Math.min(100, (daysUsed / totalDays) * 100) : 0;

  return {
    daysRemaining,
    daysUsed,
    totalDays,
    usedValue,
    remainingValue,
    dailyRate,
    progressPercent,
    currentPlan,
    currentPlanKey,
    isActive: subscription.status === 'active' && daysRemaining > 0,
    isExpired: subscription.status === 'expired' || expirationDate < now,
    // A paid plan at price 0 came from a coupon
    isCoupon: subscription.price === 0 && currentPlanKey !== 'free',
    autoRenewing: subscription.autoRenewing,
    price: subscription.price,
    currency: subscription.currency || 'EUR',
    expirationDate,
    startDate,
    renewalDate,
  };
}

/** The current product's limits, for filling the feature placeholders. */
export function currentProductValues(
  subscription: SubscriptionData,
  products: ProductData[],
  isEnterpriseTier: boolean | undefined,
): ProductValues | null {
  const effectiveId = isEnterpriseTier && (subscription.productId === 'agency_agent_yearly' || subscription.productId === 'free')
    ? 'agency_yearly'
    : subscription.productId;
  const product = products.find((p) => p.productId === effectiveId) || products.find((p) => p.productId === subscription.productId);
  if (!product) return null;
  return {
    listingsLimit: product.listingsLimit,
    promotionCoupons: product.promotionCoupons,
    premiumCoupons: product.premiumCoupons,
    highlightedCoupons: product.highlightedCoupons,
    featuredCoupons: product.featuredCoupons,
    agentCoupons: product.agentCoupons,
    teamMembersLimit: product.teamMembersLimit,
    savedSearchesLimit: product.savedSearchesLimit,
    aiMessagesLimit: product.aiMessagesLimit,
    aiInsightsLimit: product.aiInsightsLimit,
    imageDescriptionLimit: product.imageDescriptionLimit,
    price: product.price,
    durationDays: product.durationDays,
  };
}

export interface SubscriptionStanding {
  isPendingCancellation: boolean;
  /** Cancelled, but paid up until the expiry date. */
  isCancelledButActive: boolean;
  /** Show the "get a plan" card instead of the plan. */
  showNoSubscription: boolean;
}

export function subscriptionStanding(
  subscription: SubscriptionData | null,
  details: SubscriptionDetails | null,
): SubscriptionStanding {
  const isPendingCancellation = subscription?.status === 'pending_cancellation';
  const isCancelledButActive = subscription?.status === 'canceled' && !!details && !details.isExpired;
  const noSubscription = !subscription || !details
    || (subscription.status === 'canceled' && details.isExpired)
    || subscription.status === 'expired';
  return { isPendingCancellation, isCancelledButActive, showNoSubscription: noSubscription && !isCancelledButActive };
}

/** Tailwind classes of the status pill. */
export function statusColor(status?: string): string {
  switch (status) {
    case 'active': return 'bg-green-100 text-green-800';
    case 'expired': return 'bg-red-100 text-red-800';
    case 'trial': return 'bg-blue-100 text-blue-800';
    case 'grace': return 'bg-yellow-100 text-yellow-800';
    case 'canceled': return 'bg-gray-100 text-gray-800';
    case 'pending_cancellation': return 'bg-orange-100 text-orange-800';
    default: return 'bg-gray-100 text-gray-800';
  }
}

/** A long en-US date ("June 1, 2026"), or "N/A". */
export const formatSubscriptionDate = (date: Date | null): string =>
  date ? date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';
