import type { Request } from 'express';
import Agency from '../../../models/Agency';
import AgencyFeaturedSubscription, { type IAgencyFeaturedSubscription } from '../../../models/AgencyFeaturedSubscription';
import type { IUser } from '../../../models/User';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { AppError, handle } from '../../../shared/http';
import { flag, integer, objectId, oneOf, optional, readFields, text } from '../../../shared/validation';
import { FEATURED_INTERVALS } from '../../../utils/featuredSubscriptionUtils';
import { agencyRoleOf, isManager } from '../../agencyAccess';
import { discountWaiting, endFeaturedPeriods, ownedAgency, setFeatured, startFeatured } from '../application/featuredAgency';

const agencyIdOf = (req: Request): string => readFields(req.params, { agencyId: objectId() }).agencyId;
const userIdOf = (req: Request): string => String((req.user as IUser)._id);
const daysUntil = (date?: Date): number => (date ? Math.max(0, Math.ceil((new Date(date).getTime() - Date.now()) / 86_400_000)) : 0);

/** POST /api/agencies/:agencyId/featured-subscription */
export const createFeaturedSubscription = handle(async (req, res) => {
  const input = readFields(req.body, {
    interval: optional(oneOf(FEATURED_INTERVALS)), startTrial: optional(flag()), couponCode: optional(text({ max: 50 })),
  });
  const subscription = await startFeatured({
    agencyId: agencyIdOf(req), userId: userIdOf(req), interval: input.interval ?? '28days',
    couponCode: input.couponCode, startTrial: input.startTrial ?? false,
  });
  const waits = subscription.price > 0;
  res.status(201).json({
    message: waits ? 'Subscription created, pending payment' : 'Subscription activated successfully (free)',
    subscription, requiresPayment: waits, finalPrice: subscription.price,
  });
}, 'Failed to create subscription');

/** Anybody may ask whether an agency is featured; how it was paid is for the people who run it. */
export const getFeaturedSubscription = handle(async (req, res) => {
  const agencyId = agencyIdOf(req);
  const [stored, agency] = await Promise.all([
    AgencyFeaturedSubscription.findOne({ agencyId }).sort({ createdAt: -1 })
      .select('-__v -externalSubscriptionId -externalCustomerId -metadata -notes').lean(),
    Agency.findById(agencyId).select('isFeatured featuredStartDate featuredEndDate ownerId admins agents').lean(),
  ]);
  if (!agency) throw AppError.notFound('No subscription found');
  const runsAgency = isManager(agencyRoleOf(agency, (req.user as IUser | undefined)?._id));
  const subscription = stored && { ...stored, ...(runsAgency ? {} : { userId: undefined, appliedCouponCode: undefined, appliedCouponId: undefined }) };
  res.json({
    subscription,
    agency: {
      isFeatured: agency.isFeatured || false, featuredStartDate: agency.featuredStartDate, featuredEndDate: agency.featuredEndDate,
      daysRemaining: daysUntil(subscription ? subscription.currentPeriodEnd : agency.featuredEndDate),
    },
  });
}, 'Failed to fetch subscription');

/** DELETE /api/agencies/:agencyId/featured-subscription */
export const cancelFeaturedSubscription = handle(async (req, res) => {
  const agencyId = agencyIdOf(req);
  const { immediately = false } = readFields(req.body, { immediately: optional(flag()) });
  await ownedAgency(agencyId, userIdOf(req));
  const subscription = await AgencyFeaturedSubscription.findOne({ agencyId, status: { $in: ['active', 'trial'] } });
  if (!subscription) throw AppError.notFound('No active subscription found');
  const now = new Date();
  subscription.canceledAt = now;
  subscription.autoRenewing = false;
  subscription.cancelAtPeriodEnd = true;
  if (immediately) {
    subscription.status = 'canceled';
    subscription.currentPeriodEnd = now;
  }
  await subscription.save();
  if (immediately) await setFeatured(agencyId, subscription.currentPeriodStart, now);
  res.json({
    message: immediately ? 'Subscription canceled immediately' : 'Subscription will be canceled at the end of current period', subscription,
  });
}, 'Failed to cancel subscription');

/** An administrator confirms a payment that arrived outside the application. */
export const confirmPayment = handle(async (req, res) => {
  const agencyId = agencyIdOf(req);
  const input = readFields(req.body, { externalSubscriptionId: optional(text({ max: 200 })), externalCustomerId: optional(text({ max: 200 })) });
  const now = new Date();
  const subscription: IAgencyFeaturedSubscription | null = await AgencyFeaturedSubscription.findOneAndUpdate(
    { agencyId, status: 'pending_payment' }, { $set: { ...input, status: 'active', lastPaymentDate: now } }, { new: true },
  );
  if (!subscription) throw AppError.notFound('No pending subscription found');
  await setFeatured(agencyId, subscription.startDate, subscription.currentPeriodEnd);
  recordSecurityEvent({ type: 'payment.state_changed', userId: userIdOf(req), req, details: { action: 'featured_agency_paid', agencyId, subscriptionId: String(subscription._id) } });
  res.json({ message: 'Payment confirmed, subscription activated', subscription });
}, 'Failed to confirm payment');

/** POST /api/agencies/:agencyId/featured-subscription/apply-coupon */
export const applyCoupon = handle(async (req, res) => {
  const { couponCode } = readFields(req.body, { couponCode: text({ min: 1, max: 50 }) });
  res.json({ message: 'Coupon applied successfully', ...(await discountWaiting(agencyIdOf(req), userIdOf(req), couponCode)) });
}, 'Failed to apply coupon');

export const checkExpiredSubscriptions = handle(async (_req, res) => {
  const updatedCount = await endFeaturedPeriods();
  res.json({ message: `Checked and updated ${updatedCount} expired subscriptions`, updatedCount });
}, 'Failed to check expired subscriptions');

export const getAllFeaturedSubscriptions = handle(async (req, res) => {
  const { status, page = 1, limit = 20 } = readFields(req.query, {
    status: optional(oneOf(['active', 'trial', 'expired', 'canceled', 'pending_payment'] as const)),
    page: optional(integer({ min: 1, max: 100_000 })), limit: optional(integer({ min: 1, max: 200 })),
  });
  const query = status ? { status } : {};
  const [subscriptions, total] = await Promise.all([
    AgencyFeaturedSubscription.find(query).populate('agencyId', 'name slug logo').populate('userId', 'name email')
      .sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    AgencyFeaturedSubscription.countDocuments(query),
  ]);
  res.json({ subscriptions, total, page, totalPages: Math.ceil(total / limit) });
}, 'Failed to fetch subscriptions');
