import { describe, expect, it } from 'vitest';
import { planLevel, withOwnPlan } from '@/components/shared/subscription/ownPlan';

describe('ownPlan', () => {
  it('places known plans and plans staff made themselves', () => {
    expect(planLevel({ productId: 'seller_enterprise_yearly' })).toBe(3);
    expect(planLevel({ productId: 'gold', tier: 'pro', billingPeriod: 'yearly' })).toBe(2);
    expect(planLevel({ productId: 'free_tier', tier: 'free' })).toBe(0);
  });

  it('adds the own plan only when the shop does not show it', () => {
    const shop = [{ productId: 'a' }];
    expect(withOwnPlan(shop, { productId: 'hidden' })).toEqual([{ productId: 'a' }, { productId: 'hidden' }]);
    expect(withOwnPlan(shop, { productId: 'a' })).toBe(shop);
    expect(withOwnPlan(shop, null)).toBe(shop);
  });
});
