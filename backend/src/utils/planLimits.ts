import Product from '../models/Product';
import Subscription from '../models/Subscription';
import { extraUsesOf } from '../modules/usage/infrastructure/extraUses';
import { freePlan } from '../modules/billing/infrastructure/freePlan';
import {
  FREE_TIER_LIMITS,
  PRO_TIER_LIMITS,
  ENTERPRISE_TIER_LIMITS,
  PRO_BUYER_LIMITS,
} from '../config/subscriptionConstants';

/**
 * How much of a feature a user's real plan gives: a month for AI, at once for saved searches.
 *
 * IMPORTANT — why this is not just `user.isSubscribed`:
 * A user's premium access can come from several places, and `isSubscribed` /
 * `hasActiveSubscription()` (which check the top-level `subscriptionExpiresAt`)
 * DO NOT cover all of them. In particular, agency owners/agents get their plan
 * via the embedded `user.subscription` object (synced by `getMe`) and/or a
 * `Subscription` collection document — their `isSubscribed` flag is often false
 * and their expiry lives in `user.subscription.expiresAt`, not
 * `user.subscriptionExpiresAt`. Relying on `isSubscribed` alone made every
 * agency/enterprise user fall through to the free tier.
 *
 * This resolver mirrors the same cascade `getCurrentSubscription` uses so the
 * limit shown matches the user's real account status.
 */

/** Which limit is asked for, and the Product field where an admin can set it. */
const PRODUCT_FIELDS = {
  AI_MESSAGES: 'aiMessagesLimit',
  ROOM_STYLES: 'roomStyleLimit',
  IMAGE_DESCRIPTIONS: 'imageDescriptionLimit',
  AI_INSIGHTS: 'aiInsightsLimit',
  SAVED_SEARCHES: 'savedSearchesLimit',
} as const;

export type PlanFeature = keyof typeof PRODUCT_FIELDS;

export const UNLIMITED_USES = -1;

// Embedded subscription / Subscription-doc statuses that still grant access.
const ACTIVE_SUB_STATUSES = ['active', 'trial', 'grace', 'pending_cancellation'];

/** Map a plan/product id string to a limit when the Product has none. */
const limitFromPlanString = (plan: string, feature: PlanFeature): number => {
  const p = plan.toLowerCase();
  if (p.includes('enterprise') || p.includes('agency')) return ENTERPRISE_TIER_LIMITS[feature];
  if (p.includes('buyer')) return PRO_BUYER_LIMITS[feature];
  if (p.includes('yearly')) return PRO_TIER_LIMITS.YEARLY[feature];
  if (p.includes('monthly')) return PRO_TIER_LIMITS.MONTHLY[feature];
  return FREE_TIER_LIMITS[feature];
};

/** Map a normalized subscription tier to a limit. */
const limitFromTier = (tier: string, feature: PlanFeature): number => {
  switch (tier) {
    case 'agency_owner':
    case 'agency_agent':
      return ENTERPRISE_TIER_LIMITS[feature];
    case 'pro':
      return PRO_TIER_LIMITS.MONTHLY[feature];
    case 'buyer':
      return PRO_BUYER_LIMITS[feature];
    default:
      return FREE_TIER_LIMITS[feature];
  }
};

/** What an account without a plan may use. */
export const freeLimit = async (feature: PlanFeature): Promise<number> => {
  const set = (await freePlan()).product?.[PRODUCT_FIELDS[feature]];
  return typeof set === 'number' ? set : FREE_TIER_LIMITS[feature];
};

/** Whether a limit is more than everybody has for free. */
const isMoreThanFree = async (limit: number, feature: PlanFeature): Promise<boolean> => {
  if (limit === UNLIMITED_USES) return true;
  const free = await freeLimit(feature);
  return free !== UNLIMITED_USES && limit > free;
};

/** The number staff set for the plan; without one, what the plan's name or tier stands for. */
export const limitFromProductId = async (productId: string, feature: PlanFeature, tier?: string): Promise<number> => {
  const [product, free] = await Promise.all([Product.findOne({ productId }).lean(), freeLimit(feature)]);
  const raw = product?.[PRODUCT_FIELDS[feature]];
  const limit = typeof raw === 'number' ? raw : tier ? limitFromTier(tier, feature) : limitFromPlanString(productId, feature);
  // Buying something never leaves an account with less than it had for free.
  return limit === -1 || free === -1 ? -1 : Math.max(limit, free);
};

/**
 * What the user's plan gives.
 * Returns -1 for unlimited, otherwise the number of uses.
 * Checks (in priority order): embedded subscription tier → isSubscribed+plan →
 * active Subscription document → legacy proSubscription → free tier.
 */
const planLimitOf = async (user: any, feature: PlanFeature): Promise<number> => {
  const now = new Date();

  // 1. Embedded, getMe-synced subscription (covers agency owners/agents, pro, buyer).
  const sub = user?.subscription;
  const embeddedActive =
    sub &&
    ACTIVE_SUB_STATUSES.includes(sub.status) &&
    (!sub.expiresAt || new Date(sub.expiresAt) > now);
  if (embeddedActive && sub.tier && sub.tier !== 'free') {
    return user.subscriptionPlan ? limitFromProductId(user.subscriptionPlan, feature, sub.tier) : limitFromTier(sub.tier, feature);
  }

  // 2. Direct paid subscription flag + plan (web/stripe/paddle subscribers).
  const flagActive =
    user?.isSubscribed &&
    ((typeof user.hasActiveSubscription === 'function' && user.hasActiveSubscription()) ||
      (user.subscriptionExpiresAt && new Date(user.subscriptionExpiresAt) > now));
  if (flagActive && user.subscriptionPlan) {
    return limitFromProductId(user.subscriptionPlan, feature);
  }

  // 3. Active Subscription collection document (coupon/agency docs, store-based subs).
  try {
    const subscriptionDoc = await Subscription.findOne({
      userId: { $in: [user._id, String(user._id)] },
      status: { $in: ['active', 'trial', 'grace'] },
      expirationDate: { $gt: now },
    })
      .sort({ createdAt: -1 })
      .lean();
    if (subscriptionDoc?.productId) {
      return limitFromProductId(subscriptionDoc.productId, feature);
    }
  } catch {
    // Non-fatal: fall through to remaining checks.
  }

  // 4. Legacy proSubscription.
  const pro = user?.proSubscription;
  if (pro?.isActive && pro.expiresAt && new Date(pro.expiresAt) > now) {
    return PRO_TIER_LIMITS.MONTHLY[feature];
  }

  // 5. Free tier.
  return freeLimit(feature);
};

/** What a user may use: what the plan gives, and what the team added for this account. */
export const resolvePlanLimit = async (user: any, feature: PlanFeature): Promise<number> => {
  const limit = await planLimitOf(user, feature);
  return limit === UNLIMITED_USES ? limit : limit + await extraUsesOf(user?._id, feature);
};

/** Whether the user's plan gives more than everybody has for free. What the team added does not count. */
export const hasMoreThanFree = async (user: any, feature: PlanFeature): Promise<boolean> => isMoreThanFree(await planLimitOf(user, feature), feature);
