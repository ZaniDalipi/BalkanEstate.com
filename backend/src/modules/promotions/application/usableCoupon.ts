import { Agency } from '../../agencies/models';
import { PromotionCoupon, type IPromotionCoupon } from '../../billing/models';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { AppError } from '../../../shared/http/coded';
import { countUnknownCode, refuseGuessers } from '../../../infrastructure/security/guessGuard';
import { couponMisfit, type CouponUse } from '../domain/couponRules';

const FORMAT = /^[A-Za-z0-9_-]{3,50}$/;

/** A coupon made for a subscriber is theirs, and their agency's when they own one. */
const isMeantFor = async (coupon: IPromotionCoupon, userId: string): Promise<boolean> => {
  const owner = coupon.generatedForUserId;
  if (!owner || String(owner) === userId) return true;
  return Boolean(await Agency.exists({ ownerId: owner, agents: userId }));
};

/** The coupon and what it takes off, when this person may use it for this; otherwise a refusal that says why. */
export const usableCoupon = async (rawCode: unknown, userId: string, use: CouponUse): Promise<{ coupon: IPromotionCoupon; discount: number }> => {
  const refuse = (message: string, reason: string, status = 400): never => {
    recordSecurityEvent({ type: 'promo.refused', userId, details: { reason } });
    throw new AppError(status, 'COUPON_ERROR', message, 'couponCode', { error: message });
  };
  await refuseGuessers(userId);
  const code = typeof rawCode === 'string' ? rawCode.trim() : '';
  if (!FORMAT.test(code)) return refuse('Please enter a coupon code', 'format');
  const coupon = await PromotionCoupon.findOne({ code: code.toUpperCase() });
  // A coupon of somebody else answers like one that does not exist.
  if (!coupon || !(await isMeantFor(coupon, userId))) {
    await countUnknownCode(userId);
    return refuse('This coupon code does not exist. Please check the code and try again.', coupon ? 'other_account' : 'unknown', 404);
  }
  if (coupon.status === 'disabled') return refuse('This coupon has been deactivated and is no longer available.', 'disabled');
  if (coupon.maxTotalUses && coupon.currentTotalUses >= coupon.maxTotalUses) {
    return refuse('This coupon has reached its maximum number of uses and is no longer available.', 'used_up');
  }
  if (new Date() < coupon.validFrom) return refuse('This coupon is not valid yet.', 'too_early');
  if (!coupon.isValid()) return refuse(`This coupon expired on ${coupon.validUntil.toLocaleDateString()}. It is no longer valid.`, 'expired');
  if (!(await coupon.canBeUsedBy(userId as never))) return refuse('You have already used this coupon the maximum number of times allowed.', 'used_by_account');
  const misfit = couponMisfit(coupon, use);
  if (misfit) return refuse(misfit, 'does_not_fit');
  return { coupon, discount: coupon.calculateDiscount(use.price) };
};
