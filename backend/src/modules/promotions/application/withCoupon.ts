import type mongoose from 'mongoose';
import type { IPromotionCoupon } from '../../../models/PromotionCoupon';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { AppError } from '../../../shared/http';
import { claimCoupon, releaseCoupon } from '../infrastructure/couponClaims';

export interface CouponSpend { coupon: IPromotionCoupon; discount: number; userId: string; useId: mongoose.Types.ObjectId }

/** Uses the coupon first, then does the work, and gives the coupon back when the work fails. */
export const withCoupon = async <T>(spend: CouponSpend | null, work: () => Promise<T>): Promise<T> => {
  if (!spend) return work();
  const { coupon, discount, userId, useId } = spend;
  const usedAt = await claimCoupon(coupon._id as never, { userId, useId, discount });
  if (!usedAt) {
    const message = 'This coupon has just been used and is no longer available.';
    throw new AppError(409, 'COUPON_USED_UP', message, 'couponCode', { error: message });
  }
  try {
    const result = await work();
    recordSecurityEvent({ type: 'promo.redeemed', userId, details: { couponId: String(coupon._id), useId: String(useId), discount } });
    return result;
  } catch (error) {
    await releaseCoupon(coupon._id as never, useId, usedAt);
    throw error;
  }
};
