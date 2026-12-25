import type mongoose from 'mongoose';
import { Types } from 'mongoose';
import PromotionCoupon from '../../../models/PromotionCoupon';

/**
 * Uses a promotion coupon in one database step: total limit, limit per person,
 * dates and state are part of the condition, so two requests at the same
 * moment cannot both take the last use. Answers when it was used, or null.
 */
export const claimCoupon = async (
  couponId: mongoose.Types.ObjectId | string,
  { userId, useId, discount }: { userId: mongoose.Types.ObjectId | string; useId: mongoose.Types.ObjectId; discount: number },
): Promise<Date | null> => {
  const now = new Date();
  const person = new Types.ObjectId(String(userId));
  const usesBy = { $size: { $filter: { input: { $ifNull: ['$usageHistory', []] }, as: 'use', cond: { $eq: ['$$use.userId', person] } } } };
  const below = (used: unknown, limit: string) => ({ $or: [{ $lte: [{ $ifNull: [limit, 0] }, 0] }, { $lt: [used, limit] }] });
  const result = await PromotionCoupon.updateOne(
    {
      _id: couponId, status: 'active', validFrom: { $lte: now }, validUntil: { $gte: now },
      $expr: { $and: [below('$currentTotalUses', '$maxTotalUses'), below(usesBy, '$maxUsesPerUser')] },
    },
    { $inc: { currentTotalUses: 1 }, $push: { usageHistory: { userId: person, promotionId: useId, usedAt: now, discountApplied: discount } } },
  );
  return result.modifiedCount === 1 ? now : null;
};

/** Gives the use back when what it was taken for did not happen. */
export const releaseCoupon = async (couponId: mongoose.Types.ObjectId | string, useId: mongoose.Types.ObjectId, usedAt: Date): Promise<void> => {
  const use = { promotionId: useId, usedAt };
  await PromotionCoupon.updateOne(
    { _id: couponId, usageHistory: { $elemMatch: use }, currentTotalUses: { $gt: 0 } },
    { $inc: { currentTotalUses: -1 }, $pull: { usageHistory: use } },
  );
};
