import type { Request } from 'express';
import Agency from '../../../models/Agency';
import Promotion, { type IPromotion } from '../../../models/Promotion';
import type { IProperty } from '../../../models/Property';
import type { IUser } from '../../../models/User';
import {
  URGENT_MODIFIER, calculateDiscountedPrice, getAgencyAllocation, getPromotionPrice, hasActivePromotion, updatePropertyPromotion,
  verifyPropertyOwnership, type PromotionDuration, type PromotionTierType,
} from '../../../services/promotion/promotionService';
import { AppError, handle } from '../../../shared/http';
import { flag, integer, objectId, optional, readFields, text, type Reader } from '../../../shared/validation';
import { fromMinor, toMinor } from '../../billing/domain/money';
import { daysToExtend, extendedEnd, isPromotionDays, LONGEST_PROMOTION_DAYS, PROMOTION_DAYS } from '../domain/promotionDays';
import { grantPromotion } from '../application/grantPromotion';
import { usableCoupon } from '../application/usableCoupon';
import { withCoupon } from '../application/withCoupon';

/**
 * Promoting a listing. No payment provider is connected here yet: only what
 * costs nothing after a coupon or the agency's allowance can be started.
 */

const TIERS: readonly string[] = ['featured', 'highlight', 'premium'];
const userIdOf = (req: Request): string => String((req.user as IUser)._id);
const days = (raw: unknown): PromotionDuration => {
  const parsed = integer({ min: 1, max: 365 })(raw);
  if (parsed.ok === false || !isPromotionDays(parsed.value)) throw AppError.badRequest('INVALID_DURATION', `A promotion can last ${PROMOTION_DAYS.join(', ')} days.`, 'duration');
  return parsed.value;
};
const coupon: Reader<string | undefined> = optional(text({ max: 50 }));

interface Order { propertyId: string; tier: PromotionTierType; duration: PromotionDuration; urgent: boolean; couponCode?: string; allowance: boolean; property: IProperty }

/** What was asked for, checked against the caller's own listing. */
const readOrder = async (req: Request): Promise<Order> => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  if (!body.propertyId || !body.promotionTier || !body.duration) {
    throw AppError.badRequest('MISSING_REQUIRED_FIELDS', 'Property ID, promotion tier, and duration are required');
  }
  if (typeof body.promotionTier !== 'string' || !TIERS.includes(body.promotionTier)) {
    throw AppError.badRequest('INVALID_TIER', 'Invalid promotion tier. Must be featured, highlight, or premium', 'promotionTier');
  }
  const duration = days(body.duration);
  const input = readFields(body, { propertyId: objectId(), hasUrgentBadge: optional(flag()), useAgencyAllocation: optional(flag()), couponCode: coupon });
  const { property, error } = await verifyPropertyOwnership(input.propertyId, userIdOf(req));
  if (error || !property) throw new AppError(404, 'PROPERTY_ERROR', error ?? 'Property not found');
  if (await hasActivePromotion(input.propertyId)) throw AppError.badRequest('ALREADY_PROMOTED', 'This property is already promoted');
  return {
    propertyId: input.propertyId, tier: body.promotionTier as PromotionTierType, duration, urgent: input.hasUrgentBadge ?? false,
    couponCode: input.couponCode, allowance: input.useAgencyAllocation ?? false, property,
  };
};

const ALLOWANCE_FIELD: Partial<Record<PromotionTierType, 'monthlyFeaturedAds' | 'monthlyHighlightAds' | 'monthlyPremiumAds'>> = { featured: 'monthlyFeaturedAds', highlight: 'monthlyHighlightAds', premium: 'monthlyPremiumAds' };

const allowanceOf = async (userId: string, tier: PromotionTierType) => {
  const agency = await Agency.findOne({ ownerId: userId });
  if (!agency) throw AppError.forbidden('NO_AGENCY', 'Agency allocation requested but no agency found');
  const plan = getAgencyAllocation(agency.isSubscriptionActive() ? agency.subscriptionPlan || 'free' : 'free');
  if (!plan) throw AppError.forbidden('INVALID_PLAN', 'Invalid agency subscription plan');
  const field = ALLOWANCE_FIELD[tier];
  const perMonth = field ? plan[field] : 0;
  const usage = await (Promotion as unknown as { getAgencyMonthlyUsage(id: unknown): Promise<Record<PromotionTierType, number>> }).getAgencyMonthlyUsage(agency._id);
  if (usage[tier] >= perMonth) throw AppError.forbidden('ALLOCATION_EXCEEDED', `Your agency has used all ${tier} promotions for this month`);
  return { agencyId: agency._id as never, perMonth };
};

const agencyDiscount = async (userId: string): Promise<number> => {
  const agency = await Agency.findOne({ agents: userId });
  return (agency && getAgencyAllocation(agency.subscriptionPlan || 'free')?.discountPercentage) || 0;
};

const priced = async (userId: string, price: number, order: Order) => {
  if (!order.couponCode || price <= 0) return { price, used: undefined };
  const used = await usableCoupon(order.couponCode, userId, { tier: order.tier, duration: order.duration, price });
  return { price: fromMinor(toMinor(price) - toMinor(used.discount)), used };
};

/** POST /api/promotions */
export const purchasePromotion = handle(async (req, res) => {
  const userId = userIdOf(req);
  const order = await readOrder(req);
  const allowance = order.allowance ? await allowanceOf(userId, order.tier) : undefined;
  const originalAmount = allowance ? (order.urgent ? URGENT_MODIFIER.price : 0) : getPromotionPrice(order.tier, order.duration, order.urgent);
  const own = allowance ? originalAmount : fromMinor(toMinor(calculateDiscountedPrice(originalAmount, await agencyDiscount(userId))));
  const { price, used } = await priced(userId, own, order);
  if (price > 0) {
    throw new AppError(402, 'PAYMENT_REQUIRED', 'This promotion has to be paid for through checkout', undefined, { amount: price, currency: 'EUR' });
  }
  const promotion = await grantPromotion({ userId, propertyId: order.propertyId, tier: order.tier, days: order.duration, urgent: order.urgent, coupon: used, allowance });
  const { property } = order;
  res.status(201).json({
    message: 'Property promotion created successfully',
    promotion,
    property: { id: property._id, title: property.title, address: property.address, city: property.city },
    pricing: { originalAmount, couponDiscount: used?.discount ?? 0, finalAmount: price, currency: 'EUR', isFromAgencyAllocation: Boolean(allowance) },
  });
}, 'Error creating promotion');

const notConfigured = (price: number, discount: number): AppError =>
  new AppError(503, 'PAYMENT_NOT_CONFIGURED', 'Payment processing is not yet configured. Please contact support.', undefined, {
    pricing: { originalPrice: fromMinor(toMinor(price) + toMinor(discount)), discount, finalPrice: price, currency: 'EUR' },
  });

/** POST /api/promotions/checkout */
export const createPromotionCheckout = handle(async (req, res) => {
  const userId = userIdOf(req);
  const order = await readOrder(req);
  const { price, used } = await priced(userId, getPromotionPrice(order.tier, order.duration, order.urgent), order);
  if (price > 0) throw notConfigured(price, used?.discount ?? 0);
  const promotion = await grantPromotion({ userId, propertyId: order.propertyId, tier: order.tier, days: order.duration, urgent: order.urgent, coupon: used });
  res.status(201).json({ success: true, message: 'Promotion activated (free with coupon)', promotion, isFree: true });
}, 'Error creating checkout session');

const ownPromotion = async (id: string, userId: string): Promise<IPromotion> => {
  const promotion = (await Promotion.findById(id)) ?? (await Promotion.findOne({ propertyId: id, isActive: true, endDate: { $gt: new Date() } }));
  if (!promotion) throw AppError.notFound('Promotion not found');
  if (String(promotion.userId) !== userId) throw AppError.forbidden('FORBIDDEN', 'Not authorized to extend this promotion');
  return promotion;
};

const requireRoom = (endDate: Date, duration: PromotionDuration): void => {
  const possible = daysToExtend(endDate);
  if (duration <= possible) return;
  const days = PROMOTION_DAYS.filter((choice) => choice <= possible);
  const instead = days.length > 0 ? `Choose ${days.join(' or ')} days.` : 'Extend it when fewer days are left.';
  throw new AppError(400, 'TOO_LONG', `A promotion can run ${LONGEST_PROMOTION_DAYS} days from today at most, so ${possible} more days are possible. ${instead}`, 'duration', { possible, choices: days });
};

/** POST /api/promotions/:id/extend */
export const extendPromotion = handle(async (req, res) => {
  const userId = userIdOf(req);
  const duration = days((req.body as { duration?: unknown } | undefined)?.duration);
  const { couponCode } = readFields(req.body, { couponCode: coupon });
  const promotion = await ownPromotion(readFields(req.params, { id: objectId() }).id, userId);
  const propertyId = String(promotion.propertyId);
  const { property, error } = await verifyPropertyOwnership(propertyId, userId);
  if (error || !property) throw AppError.notFound('Property not found');

  requireRoom(promotion.endDate, duration);

  const tier = promotion.promotionTier as PromotionTierType;
  const { price, used } = await priced(userId, getPromotionPrice(tier, duration), { propertyId, tier, duration, urgent: false, couponCode, allowance: false, property });
  if (price > 0 || !used) throw notConfigured(price, used?.discount ?? 0);

  const extended = await withCoupon({ ...used, userId, useId: promotion._id as never }, async () => {
    const end = extendedEnd(promotion.endDate, duration);
    promotion.endDate = end;
    promotion.duration += duration;
    promotion.isActive = true;
    promotion.notes = `${promotion.notes ?? ''} | Extended with coupon: ${used.coupon.code}`;
    await promotion.save();
    await updatePropertyPromotion(propertyId, { isPromoted: true, promotionEndDate: end });
    return promotion;
  });
  res.status(200).json({
    success: true, message: 'Promotion extended successfully (free with coupon)', promotion: extended, newEndDate: extended.endDate.toISOString(), isFree: true,
  });
}, 'Error extending promotion');

/** Answers of a payment provider for promotions: none is connected, so nothing can be confirmed. */
const confirmNothing = handle(async (req) => {
  readFields(req.body, { sessionId: text({ max: 200 }) });
  throw new AppError(503, 'PAYMENT_NOT_CONFIGURED', 'Payment confirmation is not yet configured. Please contact support.');
}, 'Error confirming payment');
export const confirmPromotionPayment = confirmNothing;
export const confirmExtensionPayment = confirmNothing;
