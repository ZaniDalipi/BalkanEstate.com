import type { AgencyDuration, PromoDuration, PromoTier, PromotionPlan, SelectedPlan } from './pricingTypes';

/** Listing promotion prices used when the API has no plan (or no price) for a tier. */
export const DEFAULT_PROMOTION_PRICING: Record<string, Record<number, number>> = {
  featured: { 7: 9, 30: 29, 90: 69 },
  highlight: { 7: 19, 30: 49, 90: 119 },
  premium: { 7: 39, 30: 99, 90: 229 },
};

/** Agency featuring prices used when the API has no plan (or no price) for a tier. */
export const DEFAULT_AGENCY_FEATURE_PRICING: Record<string, Record<number, number>> = {
  featured: { 7: 6.99, 14: 11.99, 28: 24.99, 90: 49.99 },
};

type DurationKey = keyof PromotionPlan['pricing'];
const durationKey = (days: number) => `duration${days}` as DurationKey;

function planPrice(plans: PromotionPlan[], defaults: Record<string, Record<number, number>>, tier: string, days: number): number {
  const plan = plans.find((p) => p.tier === tier);
  const fallback = defaults[tier]?.[days] ?? 0;
  return plan?.pricing ? plan.pricing[durationKey(days)] ?? fallback : fallback;
}

/** The price of a listing promotion tier for a duration. */
export const promotionPrice = (plans: PromotionPlan[], tier: string, days: number) =>
  planPrice(plans, DEFAULT_PROMOTION_PRICING, tier, days);

/** The price of featuring an agency for a duration. */
export const agencyPrice = (plans: PromotionPlan[], tier: string, days: number) =>
  planPrice(plans, DEFAULT_AGENCY_FEATURE_PRICING, tier, days);

/** A special offer's price for a duration, else its 30-day, else its 7-day price. */
export const offerPrice = (pricing: PromotionPlan['pricing'], days: number): number =>
  pricing[durationKey(days)] ?? pricing.duration30 ?? pricing.duration7 ?? 0;

/** "Featured" from "featured". */
export const tierLabel = (tier: string) => tier.charAt(0).toUpperCase() + tier.slice(1);

export function promotionCheckout(plans: PromotionPlan[], tier: PromoTier, days: PromoDuration): SelectedPlan {
  return {
    name: `${tierLabel(tier)} Promotion - ${days} days`,
    price: promotionPrice(plans, tier, days),
    interval: 'once',
    productId: `listing_promo_${tier}_${days}days`,
  };
}

export function offerCheckout(offer: PromotionPlan, days: PromoDuration): SelectedPlan {
  return {
    name: `${offer.name} - ${days} days`,
    price: offerPrice(offer.pricing, days),
    interval: 'once',
    productId: `special_offer_${offer.id}_${days}days`,
  };
}

const AGENCY_DURATION_LABELS: Record<AgencyDuration, string> = { 7: '1 Week', 14: '2 Weeks', 28: '4 Weeks', 90: '90 Days' };

export function agencyCheckout(plans: PromotionPlan[], tier: string, days: AgencyDuration): SelectedPlan {
  const plan = plans.find((p) => p.tier === tier);
  return {
    name: `${plan?.name || 'Featured Agency'} - ${AGENCY_DURATION_LABELS[days]}`,
    price: agencyPrice(plans, tier, days),
    interval: 'once',
    productId: `${tier}_agency_${days}days`,
  };
}
