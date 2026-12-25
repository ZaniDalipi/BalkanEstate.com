import mongoose from 'mongoose';
import Promotion, { type IPromotion } from '../../../models/Promotion';
import User from '../../../models/User';
import { AppError } from '../../../shared/http';
import type { IPromotionCoupon } from '../../../models/PromotionCoupon';
import {
  calculateNextRefreshDate, updatePropertyPromotion, type PromotionDuration, type PromotionTierType,
} from '../../../services/promotion/promotionService';
import { withCoupon } from './withCoupon';

export interface PromotionGrant {
  userId: string;
  propertyId: string;
  tier: PromotionTierType;
  days: PromotionDuration;
  urgent: boolean;
  coupon?: { coupon: IPromotionCoupon; discount: number };
  /** Set when the agency's monthly allowance pays for it. */
  allowance?: { agencyId: mongoose.Types.ObjectId; perMonth: number };
}

const usedThisMonth = async (agencyId: mongoose.Types.ObjectId, tier: PromotionTierType): Promise<number> => {
  const usage = await (Promotion as unknown as { getAgencyMonthlyUsage(id: mongoose.Types.ObjectId): Promise<Record<PromotionTierType, number>> })
    .getAgencyMonthlyUsage(agencyId);
  return usage[tier] ?? 0;
};

/** Starts a promotion that costs nothing: paid for by a coupon or by the agency's allowance. */
export const grantPromotion = async (grant: PromotionGrant): Promise<IPromotion> => {
  const { userId, propertyId, tier, days, urgent, coupon, allowance } = grant;
  const promotionId = new mongoose.Types.ObjectId();
  const start = new Date();
  const end = new Date(start);
  end.setDate(end.getDate() + days);

  const spend = coupon && coupon.discount > 0 ? { ...coupon, userId, useId: promotionId } : null;
  const promotion = await withCoupon(spend, async () => {
    const created = await Promotion.create({
      _id: promotionId, userId, propertyId, startDate: start, endDate: end, isActive: true,
      promotionType: tier === 'highlight' ? 'highlighted' : tier, promotionTier: tier, duration: days, hasUrgentBadge: urgent,
      price: 0, currency: 'EUR', paymentStatus: 'paid', isFromAgencyAllocation: Boolean(allowance), agencyId: allowance?.agencyId,
      viewsGenerated: 0, inquiriesGenerated: 0, savesGenerated: 0, lastRefreshedAt: start,
      nextRefreshAt: tier === 'highlight' ? calculateNextRefreshDate(start, end) : null, refreshCount: 0, purchasedVia: 'web',
      notes: coupon ? `Coupon applied: ${coupon.coupon.code} (€${coupon.discount.toFixed(2)} discount)` : undefined,
    });
    // Counted again with this one in it: of requests at the same moment none gets past the allowance.
    if (allowance && (await usedThisMonth(allowance.agencyId, tier)) > allowance.perMonth) {
      await Promotion.deleteOne({ _id: promotionId });
      throw AppError.forbidden('ALLOCATION_EXCEEDED', `Your agency has used all ${tier} promotions for this month`);
    }
    return created;
  });

  await updatePropertyPromotion(propertyId, { isPromoted: true, promotionTier: tier, promotionStartDate: start, promotionEndDate: end, hasUrgentBadge: urgent });
  await User.updateOne({ _id: userId }, { $inc: { promotedAdsCount: 1 } });
  return promotion;
};
