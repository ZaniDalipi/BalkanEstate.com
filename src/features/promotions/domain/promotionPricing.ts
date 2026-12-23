/** What a promotion choice costs: tier and length, urgent badge, agency discount or allowance, coupon. */
import type { AgencyAllocation, CouponValidationResult, PromotionPricing, PromotionTiersResponse } from '@/src/shared/types';
import type { PromotionDuration, PromotionTierType } from './promotionTypes';

const DAY_MS = 24 * 60 * 60 * 1000;

/** What the owner has picked so far. */
export interface PromotionChoice {
  tier: PromotionTierType | null;
  /** The running promotion's tier, when extending or adding the urgent badge. */
  currentTier?: PromotionTierType;
  duration: PromotionDuration;
  urgent: boolean;
  isExtension: boolean;
  focusUrgent: boolean;
  wantsTierUpgrade: boolean;
}

export interface PriceInfo {
  original: number;
  final: number;
  savings: number;
}

/** The listed price of a tier for a length, or 0 when there is none. */
export const tierPrice = (pricing: PromotionPricing[], tier: string | null | undefined, duration: number): number =>
  pricing.find((p) => p.tierId === tier && p.duration === duration)?.price || 0;

/** The price before discounts. */
export function basePrice(data: PromotionTiersResponse | null | undefined, c: PromotionChoice): number {
  if (!data) return 0;
  // Urgent badge on its own: the badge is the whole price.
  if (c.focusUrgent && !c.wantsTierUpgrade) return c.urgent ? data.urgentModifier.price : 0;

  const tier = c.isExtension ? c.currentTier : c.tier;
  if (!tier) return 0;
  const price = tierPrice(data.pricing, tier, c.duration);
  // An extension never adds the badge.
  return !c.isExtension && c.urgent ? price + data.urgentModifier.price : price;
}

/** The price after the agency allowance, or else the agency discount and the coupon. */
export function finalPrice(
  original: number,
  o: {
    useAllowance: boolean;
    tier: PromotionTierType | null;
    urgent: boolean;
    urgentPrice: number;
    allocation: AgencyAllocation | null;
    coupon: CouponValidationResult | null;
  },
): PriceInfo {
  // The allowance covers the tier; only the badge is paid.
  if (o.useAllowance && o.tier) {
    const final = o.urgent ? o.urgentPrice : 0;
    return { original, final, savings: original - final };
  }
  let final = original;
  let savings = 0;
  if (o.allocation && o.allocation.plan.discountPercentage > 0) {
    const discount = (original * o.allocation.plan.discountPercentage) / 100;
    final = original - discount;
    savings = discount;
  }
  if (o.coupon?.isValid) {
    final = Math.max(0, final - o.coupon.discount);
    savings += o.coupon.discount;
  }
  return { original, final, savings };
}

/** Whether the agency allowance has this tier left. Never for an extension. */
export function canUseAllowance(isExtension: boolean, allocation: AgencyAllocation | null, tier: PromotionTierType | null): boolean {
  if (isExtension || !allocation || !tier) return false;
  return allocation.remaining[tier] > 0;
}

/** The end date after extending by `duration` days. */
export const extendedEndDate = (currentEndDate: Date | undefined, duration: number, now: number = Date.now()): Date => {
  const base = currentEndDate ? new Date(currentEndDate).getTime() : now;
  return new Date(base + duration * DAY_MS);
};

/** In urgent-badge mode, whether the promotion has already ended. */
export const hasEnded = (focusUrgent: boolean, currentEndDate: Date | undefined, now: number = Date.now()): boolean =>
  focusUrgent && !!currentEndDate && new Date(currentEndDate).getTime() < now;
