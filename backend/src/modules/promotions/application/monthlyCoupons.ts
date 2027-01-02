import mongoose from 'mongoose';
import { ENTERPRISE_TIER_LIMITS, PRO_TIER_LIMITS } from '../../../config/subscriptionConstants';
import PromotionCoupon, { type IPromotionCoupon } from '../../../models/PromotionCoupon';
import { generateSecureRandomString } from '../../../utils/secureRandom';
import { COUPON_TIERS, couponsOf, missingCoupons, monthOf, type CouponCounts, type CouponTier, type PlanCoupons } from '../domain/couponShare';

const DAY = 86_400_000;
const PREFIX: Record<CouponTier, string> = { highlight: 'HL', premium: 'PR', featured: 'FT' };

export interface GivenCoupon { tier: CouponTier; code: string }
interface Validity { until: Date; days: number }

const tierOf = (coupon: Pick<IPromotionCoupon, 'applicableTiers'>): CouponTier => (coupon.applicableTiers?.[0] as CouponTier | undefined) ?? 'featured';

/** Makes codes that work once, for this account (and the team, when it owns an agency). */
const issueCoupons = async (userId: string, counts: CouponCounts, { until, days }: Validity) => {
  const now = new Date();
  const validUntil = new Date(Math.min(until.getTime(), now.getTime() + days * DAY));
  const made: IPromotionCoupon[] = [];
  for (const tier of COUPON_TIERS) {
    for (let i = 0; i < counts[tier]; i += 1) {
      made.push(await PromotionCoupon.create({
        code: `${PREFIX[tier]}-${userId.slice(-5).toUpperCase()}-${generateSecureRandomString(6).toUpperCase()}`,
        description: `Monthly ${tier} coupon`,
        discountType: 'percentage', discountValue: 100, validFrom: now, validUntil, status: 'active',
        maxTotalUses: 1, maxUsesPerUser: 1, applicableTiers: [tier], isPublic: false,
        generatedForUserId: new mongoose.Types.ObjectId(userId), notes: `Auto-generated for userId:${userId}`,
      }));
    }
  }
  return made;
};

/** This month's codes that were used or can still be used, oldest first. */
const ofThisMonth = (userId: string, now: Date): Promise<IPromotionCoupon[]> => PromotionCoupon.find({
  generatedForUserId: new mongoose.Types.ObjectId(userId), createdAt: { $gte: monthOf(now).from },
  $or: [{ currentTotalUses: { $gt: 0 } }, { status: 'active', validUntil: { $gte: now } }],
}).sort({ _id: 1 });

const countOf = (coupons: IPromotionCoupon[]): CouponCounts => {
  const counts: CouponCounts = { highlight: 0, premium: 0, featured: 0 };
  for (const coupon of coupons) counts[tierOf(coupon)] += 1;
  return counts;
};

export interface MonthlyCoupons { usable: GivenCoupon[]; used: number }

/**
 * Gives out what is missing of this month's coupons and answers which can be
 * used. Asking again, or a second payment in the same month, gives no more.
 */
const monthlyCoupons = async (userId: string, share: CouponCounts, validity: Validity): Promise<MonthlyCoupons> => {
  const now = new Date();
  const missing = missingCoupons(share, countOf(await ofThisMonth(userId, now)));
  const mine = new Set((await issueCoupons(userId, missing, validity)).map(({ _id }) => String(_id)));

  const all = await ofThisMonth(userId, now);
  const seen: CouponCounts = { highlight: 0, premium: 0, featured: 0 };
  // Of requests at the same moment, each takes back what it made too many
  const extra = all.filter((coupon) => { seen[tierOf(coupon)] += 1; return seen[tierOf(coupon)] > share[tierOf(coupon)] && mine.has(String(coupon._id)); });
  if (extra.length > 0) await PromotionCoupon.deleteMany({ _id: { $in: extra.map(({ _id }) => _id) }, currentTotalUses: 0 });

  const kept = all.filter((coupon) => !extra.includes(coupon));
  return {
    used: kept.filter(({ currentTotalUses }) => currentTotalUses > 0).length,
    usable: kept.filter(({ currentTotalUses }) => currentTotalUses === 0).map((coupon) => ({ tier: tierOf(coupon), code: coupon.code })),
  };
};

const PRO_DAYS = 30;
const AGENCY_DAYS = 14;
const PRO_SHARE: CouponCounts = { highlight: PRO_TIER_LIMITS.MONTHLY.HIGHLIGHTED_COUPONS, premium: PRO_TIER_LIMITS.MONTHLY.PREMIUM_COUPONS, featured: 0 };
const AGENCY_SHARE: CouponCounts = {
  highlight: ENTERPRISE_TIER_LIMITS.HIGHLIGHTED_COUPONS, premium: ENTERPRISE_TIER_LIMITS.PREMIUM_COUPONS, featured: ENTERPRISE_TIER_LIMITS.FEATURED_COUPONS,
};

const monthEnd = (planEnds?: Date): Date => new Date(Math.min(monthOf(new Date()).until.getTime(), planEnds?.getTime() ?? Infinity));

/** Somebody's own coupons of a Pro plan; the first ones after a payment also work in the next month. */
export const proCoupons = (userId: string, plan: PlanCoupons | null, planEnds?: Date): Promise<MonthlyCoupons> =>
  monthlyCoupons(userId, couponsOf(plan, PRO_SHARE), { until: planEnds ?? monthEnd(), days: PRO_DAYS });

/** The coupons an agency shares, in the owner's name. */
export const agencyCoupons = (ownerId: string, plan: PlanCoupons | null, planEnds?: Date): Promise<MonthlyCoupons> =>
  monthlyCoupons(ownerId, couponsOf(plan, AGENCY_SHARE), { until: monthEnd(planEnds), days: AGENCY_DAYS });

const NONE: CouponCounts = { highlight: 0, premium: 0, featured: 0 };

/** The codes of this month of an account whose plan gives none: what the team added. */
export const couponsThisMonth = (userId: string): Promise<MonthlyCoupons> => monthlyCoupons(userId, NONE, { until: monthOf(new Date()).until, days: PRO_DAYS });

/** Codes the team adds on top of the month's own; they work as long as those of a Pro plan. */
export const giveExtraCoupons = async (userId: string, tier: CouponTier, amount: number): Promise<{ codes: string[]; until: Date }> => {
  const until = new Date(Date.now() + PRO_DAYS * DAY);
  const made = await issueCoupons(userId, { ...NONE, [tier]: amount }, { until, days: PRO_DAYS });
  return { codes: made.map(({ code }) => code), until };
};
