/** Codes, coupons and what they pay for. See docs/security/PAYMENT_SECURITY.md. */
export { refuseGuessers, countUnknownCode } from '../../infrastructure/security/guessGuard';
export { usableCoupon } from './application/usableCoupon';
export { withCoupon } from './application/withCoupon';
export { grantPromotion } from './application/grantPromotion';
export { endFeaturedPeriods, startFeatured } from './application/featuredAgency';
export { couponMisfit } from './domain/couponRules';
