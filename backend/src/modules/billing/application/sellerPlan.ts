import type { IUser } from '../../users/models';
import { FREE_TIER_LIMITS, PRO_TIER_LIMITS } from '../domain/subscriptionConstants';
import Product from '../infrastructure/models/Product';
import Subscription, { type ISubscription } from '../infrastructure/models/Subscription';

export interface ListingCounts { active: number; privateSeller: number; agent: number }

/** Tiers without a payment of their own: the free ones, and those that come with an agency. */
const TIERS_WITHOUT_PAYMENT: readonly string[] = ['free', 'buyer', 'agency_agent', 'agency_owner'];

/** The payment that is in force now. A cancelled one counts until it runs out. */
const paidPlanOf = async (user: IUser): Promise<ISubscription | null> => {
  const inForce = await Subscription.findOne({
    userId: user._id,
    status: { $in: ['active', 'trial', 'grace'] },
    expirationDate: { $gt: new Date() },
  }).sort({ expirationDate: -1 });
  if (inForce) return inForce;

  return Subscription.findOne({
    userId: user._id,
    status: 'canceled',
    expirationDate: { $gt: new Date() },
  }).sort({ expirationDate: -1 });
};

/** Nothing paid is in force: back to the free plan. */
const returnToFree = async (user: IUser): Promise<void> => {
  user.subscription.tier = 'free';
  user.subscription.status = 'expired';
  user.subscription.listingsLimit = FREE_TIER_LIMITS.LISTINGS; // Free tier limit
  user.subscription.promotionCoupons = {
    monthly: 0,
    available: 0,
    used: 0,
    rollover: 0,
    lastRefresh: new Date(),
  };

  // Also update legacy fields
  user.isSubscribed = false;
  user.subscriptionPlan = undefined;
  user.subscriptionExpiresAt = undefined;
  if (user.proSubscription) {
    user.proSubscription.isActive = false;
  }

  await user.save();
};

/** Copies what was paid for onto a user record that misses it. */
const fillInPaidPlan = async (user: IUser, paidPlan: ISubscription): Promise<void> => {
  const product = await Product.findOne({ productId: paidPlan.productId });

  // Determine the correct listing limit based on product or plan type
  const isYearlyPlan = paidPlan.productId.includes('yearly');
  const defaultListingLimit = isYearlyPlan ? PRO_TIER_LIMITS.YEARLY.LISTINGS : PRO_TIER_LIMITS.MONTHLY.LISTINGS;

  user.proSubscription = {
    isActive: true,
    plan: isYearlyPlan ? 'pro_yearly' : 'pro_monthly',
    expiresAt: paidPlan.expirationDate,
    startedAt: paidPlan.startDate,
    totalListingsLimit: product?.listingsLimit || defaultListingLimit,
    activeListingsCount: user.proSubscription?.activeListingsCount || 0,
    privateSellerCount: user.proSubscription?.privateSellerCount || 0,
    agentCount: user.proSubscription?.agentCount || 0,
    promotionCoupons: {
      monthly: product?.promotionCoupons || 3,
      available: user.proSubscription?.promotionCoupons?.available || (product?.promotionCoupons || 3),
      used: user.proSubscription?.promotionCoupons?.used || 0,
      highlightCoupons: product?.highlightedCoupons || 2,
      usedHighlightCoupons: user.proSubscription?.promotionCoupons?.usedHighlightCoupons || 0,
    },
  };

  user.isSubscribed = true;
  user.subscriptionPlan = paidPlan.productId;
  user.subscriptionExpiresAt = paidPlan.expirationDate;

  await user.save();
};

/** Starts the plan record of an account older than plan records. */
const startPlanRecord = async (user: IUser, counts: ListingCounts): Promise<void> => {
  let tier: 'free' | 'pro' | 'agency_owner' | 'agency_agent' | 'buyer' = 'free';
  let listingsLimit = FREE_TIER_LIMITS.LISTINGS;
  let promotionCoupons = { monthly: 0, available: 0, used: 0, rollover: 0, lastRefresh: new Date() };
  let savedSearchesLimit = FREE_TIER_LIMITS.SAVED_SEARCHES;

  // Sync from proSubscription (legacy system)
  if (user.proSubscription?.isActive) {
    tier = 'pro';
    // Default to yearly limit for legacy subscriptions
    listingsLimit = user.proSubscription.totalListingsLimit || PRO_TIER_LIMITS.YEARLY.LISTINGS;
    if (user.proSubscription.promotionCoupons) {
      promotionCoupons = {
        monthly: user.proSubscription.promotionCoupons.monthly || 3,
        available: user.proSubscription.promotionCoupons.available || 3,
        used: user.proSubscription.promotionCoupons.used || 0,
        rollover: 0,
        lastRefresh: new Date(),
      };
    }
    savedSearchesLimit = -1; // Unlimited for Pro
  }

  user.subscription = {
    tier,
    status: 'active',
    listingsLimit,
    activeListingsCount: counts.active,
    privateSellerCount: counts.privateSeller,
    agentCount: counts.agent,
    promotionCoupons,
    savedSearchesLimit,
    totalPaid: 0,
    startDate: user.proSubscription?.startedAt || new Date(),
    expiresAt: user.proSubscription?.expiresAt,
  };
  await user.save();
};

/**
 * Brings the plan on the user record in line with what was paid, before a limit
 * is read from it. The subscriptions collection decides; the user record follows.
 * `countListings` is only asked for accounts that have no plan record yet.
 */
export const syncSellerPlan = async (user: IUser, countListings: () => Promise<ListingCounts>): Promise<void> => {
  const paidPlan = await paidPlanOf(user);

  if (!paidPlan && user.subscription && !TIERS_WITHOUT_PAYMENT.includes(user.subscription.tier)) await returnToFree(user);
  if (paidPlan && !user.proSubscription?.isActive) await fillInPaidPlan(user, paidPlan);
  if (!user.subscription) await startPlanRecord(user, await countListings());
};
