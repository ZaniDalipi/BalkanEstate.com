import type { PromotionPlan } from '../hooks/usePricingData';

/**
 * The 7-day price of a listing promotion tier, as the admin set it.
 *
 * `null` when the tier is not on sale (missing, switched off, or without a
 * 7-day price), so the caller shows no price rather than a made-up one.
 */
export function weeklyPromotionPrice(plans: readonly PromotionPlan[] | undefined, tier: string): number | null {
  const plan = plans?.find((p) => p.category === 'listing' && p.tier === tier && p.isActive !== false);
  const price = plan?.pricing?.duration7;
  return typeof price === 'number' && price >= 0 ? price : null;
}
