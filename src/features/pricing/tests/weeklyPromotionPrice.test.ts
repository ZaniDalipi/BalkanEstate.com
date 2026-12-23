import { describe, expect, it } from 'vitest';
import type { PromotionPlan } from '../domain/pricingTypes';
import { weeklyPromotionPrice } from '../domain/weeklyPromotionPrice';

const plan = (over: Partial<PromotionPlan>): PromotionPlan => ({
  id: 'p', name: 'Plan', tier: 'featured', category: 'listing', features: [], pricing: { duration7: 9 }, isActive: true, ...over,
});

describe('weeklyPromotionPrice', () => {
  it('returns the 7-day price of the listing tier', () => {
    expect(weeklyPromotionPrice([plan({ tier: 'premium', pricing: { duration7: 39 } })], 'premium')).toBe(39);
  });

  it('ignores agency plans with the same tier name', () => {
    expect(weeklyPromotionPrice([plan({ category: 'agency', pricing: { duration7: 6.99 } })], 'featured')).toBeNull();
  });

  it('gives no price for a switched-off tier, a missing 7-day price, or no plans yet', () => {
    expect(weeklyPromotionPrice([plan({ isActive: false })], 'featured')).toBeNull();
    expect(weeklyPromotionPrice([plan({ pricing: { duration30: 29 } })], 'featured')).toBeNull();
    expect(weeklyPromotionPrice(undefined, 'featured')).toBeNull();
  });
});
