import type { Request } from 'express';
import PromotionCoupon, { type IPromotionCoupon } from '../../../models/PromotionCoupon';
import type { IUser } from '../../../models/User';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { AppError, handle } from '../../../shared/http';
import { number, objectId, oneOf, optional, readFields, text } from '../../../shared/validation';
import { codeMismatch, couponChangeShape, newCouponShape } from '../domain/codeInput';
import { couponOwners } from '../application/couponOwners';
import { withoutAccountId } from '../domain/couponText';
import { usableCoupon } from '../application/usableCoupon';

/** Coupons for promoting a listing. The routes check the permission. */

const adminId = (req: Request): string => String((req.user as IUser)._id);
const view = (coupon: IPromotionCoupon) => ({
  id: coupon._id, code: coupon.code, description: coupon.description, discountType: coupon.discountType, discountValue: coupon.discountValue,
  validFrom: coupon.validFrom, validUntil: coupon.validUntil, status: coupon.status, maxTotalUses: coupon.maxTotalUses,
  maxUsesPerUser: coupon.maxUsesPerUser, currentTotalUses: coupon.currentTotalUses, applicableTiers: coupon.applicableTiers,
  applicableDurations: coupon.applicableDurations, minimumPurchaseAmount: coupon.minimumPurchaseAmount, isPublic: coupon.isPublic,
});
const adminView = (coupon: IPromotionCoupon) => ({
  ...view(coupon), description: withoutAccountId(coupon.description), createdBy: coupon.createdBy, notes: coupon.notes, createdAt: coupon.createdAt,
});
const idOf = (req: Request): string => readFields(req.params, { id: objectId() }).id;
const missing = () => AppError.notFound('Coupon not found');

export const createCoupon = handle(async (req, res) => {
  const now = new Date();
  const input = readFields(req.body, newCouponShape(now));
  const problem = codeMismatch(input);
  if (problem) throw AppError.badRequest('INVALID_FIELD', `${problem.field} ${problem.reason}`, problem.field);
  const code = input.code.toUpperCase();
  if (await PromotionCoupon.exists({ code })) throw AppError.badRequest('DUPLICATE_CODE', 'Coupon code already exists', 'code');
  const coupon = await PromotionCoupon.create({
    ...input, code, validFrom: input.validFrom ?? now, maxTotalUses: input.maxTotalUses || undefined, maxUsesPerUser: input.maxUsesPerUser ?? 1,
    applicableDurations: input.applicableDurations?.length ? input.applicableDurations : undefined, isPublic: input.isPublic ?? false,
    createdBy: adminId(req), currentTotalUses: 0, usageHistory: [],
  });
  recordSecurityEvent({ type: 'admin.action', userId: adminId(req), req, details: { action: 'coupon_created', couponId: String(coupon._id), discountType: coupon.discountType, discountValue: coupon.discountValue } });
  res.status(201).json({ message: 'Coupon created successfully', coupon: view(coupon) });
}, 'Error creating coupon');

/** For the price shown before the promotion is bought. It uses nothing up. */
export const validateCoupon = handle(async (req, res) => {
  const input = readFields(req.body, {
    price: optional(number({ min: 0, max: 100_000 })), amount: optional(number({ min: 0, max: 100_000 })),
    tier: optional(text({ max: 40 })), promotionTier: optional(text({ max: 40 })), duration: optional(number({ min: 1, max: 365 })),
  });
  const body = req.body as { couponCode?: unknown; code?: unknown };
  const price = input.price ?? input.amount;
  const code = body.couponCode ?? body.code;
  if (!code || price === undefined) throw new AppError(400, 'COUPON_ERROR', 'Please enter a coupon code', 'couponCode');
  const { coupon, discount } = await usableCoupon(code, adminId(req), { tier: input.tier ?? input.promotionTier, duration: input.duration, price });
  res.json({
    valid: true, couponCode: coupon.code, discount, finalPrice: Math.round((price - discount) * 100) / 100,
    discountType: coupon.discountType, discountValue: coupon.discountValue,
  });
}, 'Something went wrong while validating the coupon. Please try again.');

export const getAllCoupons = handle(async (req, res) => {
  const { status } = readFields(req.query, { status: optional(oneOf(['active', 'expired', 'disabled'] as const)) });
  // Newest first; the page shows them all, so the bound only stops a runaway list.
  const coupons = await PromotionCoupon.find(status ? { status } : {}).populate('createdBy', 'name email').sort({ createdAt: -1 }).limit(2_000);
  const ownerOf = await couponOwners(coupons.map(({ generatedForUserId }) => generatedForUserId));
  res.json({
    coupons: coupons.map((coupon) => ({ ...adminView(coupon), owner: ownerOf(coupon.generatedForUserId), usageCount: coupon.usageHistory?.length ?? 0 })), total: coupons.length,
  });
}, 'Error fetching coupons');

export const getPublicCoupons = handle(async (_req, res) => {
  const now = new Date();
  const coupons = await PromotionCoupon.find({ status: 'active', isPublic: true, validFrom: { $lte: now }, validUntil: { $gte: now } }).limit(100);
  res.json({
    coupons: coupons.map(({ code, description, discountType, discountValue, validUntil, applicableTiers, minimumPurchaseAmount }) =>
      ({ code, description, discountType, discountValue, validUntil, applicableTiers, minimumPurchaseAmount })),
  });
}, 'Error fetching public coupons');

export const getCouponDetails = handle(async (req, res) => {
  const coupon = await PromotionCoupon.findById(idOf(req)).populate('createdBy', 'name email')
    .populate('usageHistory.userId', 'name email').populate('usageHistory.promotionId', 'type tier status startDate endDate');
  if (!coupon) throw missing();
  res.json({ coupon: { ...adminView(coupon), updatedAt: coupon.updatedAt, usageHistory: coupon.usageHistory } });
}, 'Error fetching coupon details');

export const updateCoupon = handle(async (req, res) => {
  const { maxTotalUses, ...changes } = readFields(req.body, couponChangeShape);
  const coupon = await PromotionCoupon.findByIdAndUpdate(idOf(req), {
    $set: { ...changes, ...(maxTotalUses ? { maxTotalUses } : {}) },
    ...(maxTotalUses === 0 ? { $unset: { maxTotalUses: 1 } } : {}),
  }, { new: true, runValidators: true });
  if (!coupon) throw missing();
  recordSecurityEvent({ type: 'admin.action', userId: adminId(req), req, details: { action: 'coupon_changed', couponId: String(coupon._id), fields: Object.keys(changes) } });
  res.json({ message: 'Coupon updated successfully', coupon: view(coupon) });
}, 'Error updating coupon');

/** Coupons are never deleted: their history stays readable. */
export const deleteCoupon = handle(async (req, res) => {
  const coupon = await PromotionCoupon.findByIdAndUpdate(idOf(req), { $set: { status: 'disabled' } }, { new: true });
  if (!coupon) throw missing();
  res.json({ message: 'Coupon disabled successfully', coupon: { id: coupon._id, code: coupon.code, status: coupon.status } });
}, 'Error deleting coupon');
