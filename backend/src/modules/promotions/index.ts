/** Codes, coupons and what they pay for. See docs/security/PAYMENT_SECURITY.md. */
export { refuseGuessers, countUnknownCode } from './application/guessGuard';
export { usableCoupon } from './application/usableCoupon';
export { withCoupon } from './application/withCoupon';
export { grantPromotion } from './application/grantPromotion';
export { endFeaturedPeriods, startFeatured } from './application/featuredAgency';
export { couponMisfit } from './domain/couponRules';
export { extendedEnd, isPromotionDays, LONGEST_PROMOTION_DAYS, PROMOTION_DAYS } from './domain/promotionDays';
export { agencyCoupons, couponsThisMonth, giveExtraCoupons, proCoupons, type GivenCoupon } from './application/monthlyCoupons';
export { agencyCouponPool, type CouponPool } from './application/agencyCouponPool';
export { COUPON_TIERS, type CouponTier } from './domain/couponShare';
