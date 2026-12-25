import mongoose from 'mongoose';
import Agency, { type IAgency } from '../../../models/Agency';
import AgencyFeaturedSubscription, {
  type FeaturedSubscriptionInterval, type IAgencyFeaturedSubscription,
} from '../../../models/AgencyFeaturedSubscription';
import { AppError } from '../../../shared/http';
import { computePeriodEnd, getIntervalPrice } from '../../../utils/featuredSubscriptionUtils';
import { fromMinor, toMinor } from '../../billing/domain/money';
import { TRIAL_DAYS, daysLater, trialDaysOf } from '../domain/featuredAgency';
import { usableCoupon } from './usableCoupon';
import { withCoupon } from './withCoupon';

const RUNNING = { $in: ['active', 'trial'] };

export const setFeatured = async (agencyId: unknown, from: Date, until: Date): Promise<void> => {
  // Through save(), so the agency's score follows.
  const agency = await Agency.findById(agencyId);
  if (!agency) return;
  agency.isFeatured = until > new Date();
  agency.featuredStartDate = from;
  agency.featuredEndDate = until;
  await agency.save();
};

export const ownedAgency = async (agencyId: string, userId: string): Promise<IAgency> => {
  const agency = await Agency.findById(agencyId);
  if (!agency) throw AppError.notFound('Agency not found');
  if (String(agency.ownerId) !== userId) throw AppError.forbidden('OWNER_ONLY', 'Only the agency owner can manage this subscription');
  return agency;
};

/** One free trial per agency and per owner, also after the agency was deleted and created again. */
const trialWasUsed = async (agencyId: unknown, userId: unknown): Promise<boolean> =>
  Boolean(await AgencyFeaturedSubscription.exists({ $or: [{ agencyId }, { userId }], trialEndDate: { $exists: true, $ne: null } } as never));

const refuseSecond = async (agency: IAgency, now: Date): Promise<void> => {
  const running = await AgencyFeaturedSubscription.findOne({ agencyId: agency._id, status: RUNNING, currentPeriodEnd: { $gt: now } });
  if (running) throw new AppError(400, 'ALREADY_FEATURED', 'Active subscription already exists', undefined, { subscription: running });
  if (agency.isFeatured && agency.featuredEndDate && agency.featuredEndDate > now) {
    throw new AppError(400, 'ALREADY_FEATURED', 'Agency is already featured', undefined, { featuredEndDate: agency.featuredEndDate });
  }
};

interface Start { agencyId: string; userId: string; interval: FeaturedSubscriptionInterval; couponCode?: string; startTrial: boolean }

/** Starts what is free (the trial, or a coupon for the whole price); anything else waits for a payment. */
export const startFeatured = async ({ agencyId, userId, interval, couponCode, startTrial }: Start): Promise<IAgencyFeaturedSubscription> => {
  const now = new Date();
  const agency = await ownedAgency(agencyId, userId);
  await refuseSecond(agency, now);
  if (startTrial && (await trialWasUsed(agencyId, userId))) {
    throw AppError.conflict('TRIAL_USED', 'The free trial can only be used once');
  }

  const listPrice = startTrial ? 0 : getIntervalPrice(interval);
  const found = couponCode ? await usableCoupon(couponCode, userId, { tier: 'featured', price: listPrice }) : null;
  const longerTrial = startTrial && found ? trialDaysOf(found.coupon) : null;
  const used = found && (longerTrial || found.discount > 0) ? found : null;
  const price = fromMinor(toMinor(listPrice) - toMinor(used?.discount ?? 0));
  if (couponCode && price > 0) {
    throw AppError.badRequest('COUPON_ERROR', 'This coupon does not cover the whole price, and paying for the rest is not available yet', 'couponCode');
  }

  const trialDays = startTrial ? longerTrial ?? TRIAL_DAYS : undefined;
  const until = trialDays ? daysLater(now, trialDays) : computePeriodEnd(now, interval);
  // Only the latest choice waits for a payment.
  await AgencyFeaturedSubscription.updateMany({ agencyId, status: 'pending_payment' }, { $set: { status: 'canceled', canceledAt: now } });
  const subscriptionId = new mongoose.Types.ObjectId();
  const subscription = await withCoupon(used && { ...used, userId, useId: subscriptionId }, () => AgencyFeaturedSubscription.create({
    _id: subscriptionId, agencyId, userId, interval, price, currency: 'EUR', status: price > 0 ? 'pending_payment' : 'active',
    startDate: now, currentPeriodStart: now, currentPeriodEnd: until, trialEndDate: trialDays ? until : undefined, isTrial: startTrial, trialDays,
    appliedCouponCode: used?.coupon.code, appliedCouponId: used?.coupon._id, discountApplied: used?.discount ?? 0,
    // Nothing can be charged, so nothing renews by itself.
    autoRenewing: false, cancelAtPeriodEnd: true,
  }));
  if (price === 0) await setFeatured(agencyId, now, until);
  return subscription as IAgencyFeaturedSubscription;
};

/** Puts a coupon on a subscription that still waits for its payment. */
export const discountWaiting = async (agencyId: string, userId: string, couponCode: unknown) => {
  await ownedAgency(agencyId, userId);
  const waiting = await AgencyFeaturedSubscription.findOne({ agencyId, status: 'pending_payment' });
  if (!waiting) throw AppError.notFound('No subscription is waiting for a payment');
  if (waiting.appliedCouponId) throw AppError.conflict('COUPON_APPLIED', 'A coupon was already applied to this subscription');
  const originalPrice = waiting.price;
  const { coupon, discount } = await usableCoupon(couponCode, userId, { tier: 'featured', price: originalPrice });
  const newPrice = fromMinor(toMinor(originalPrice) - toMinor(discount));
  const subscription = await withCoupon({ coupon, discount, userId, useId: waiting._id as never }, async () => {
    const changed = await AgencyFeaturedSubscription.findOneAndUpdate(
      { _id: waiting._id, status: 'pending_payment', appliedCouponId: { $exists: false } },
      { $set: { appliedCouponCode: coupon.code, appliedCouponId: coupon._id, discountApplied: discount, price: newPrice, ...(newPrice === 0 ? { status: 'active' } : {}) } },
      { new: true },
    );
    if (!changed) throw AppError.conflict('COUPON_APPLIED', 'This subscription has just changed');
    return changed;
  });
  if (newPrice === 0) await setFeatured(agencyId, subscription.currentPeriodStart, subscription.currentPeriodEnd);
  return { subscription, originalPrice, discountApplied: discount, newPrice };
};

/** Ends the subscriptions whose time is over. There is no payment to renew them with. */
export const endFeaturedPeriods = async (now = new Date()): Promise<number> => {
  const over = await AgencyFeaturedSubscription.find({ status: RUNNING, currentPeriodEnd: { $lte: now } });
  for (const subscription of over) {
    subscription.status = 'expired';
    subscription.isTrial = false;
    await subscription.save();
    const another = await AgencyFeaturedSubscription.exists({ agencyId: subscription.agencyId, status: RUNNING, currentPeriodEnd: { $gt: now } });
    if (!another) await setFeatured(subscription.agencyId, subscription.currentPeriodStart, now);
  }
  return over.length;
};
