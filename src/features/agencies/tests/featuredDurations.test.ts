import { describe, expect, it } from 'vitest';
import { buildFeaturedPlans, isFeaturedProduct, isFreeWithCoupon } from '@/src/features/agencies/domain/featuredDurations';

const labels = { week1: '1W', weeks2: '2W', weeks4: '4W', days90: '90D', popular: 'POP', bestValue: 'BEST' };

describe('featuredDurations', () => {
  it('the built-in plans', () => {
    const plans = buildFeaturedPlans(labels, []);
    expect(Object.keys(plans)).toEqual(['7', '14', '28', '90']);
    expect(plans[28]).toEqual({ price: 24.99, label: '4W', productId: 'featured_agency_28days', badge: 'POP', highlighted: true, features: [] });
    expect(plans[90].badge).toBe('BEST');
  });

  it("a product's price and features replace the built-in ones; badge and highlight only when given", () => {
    const plans = buildFeaturedPlans(labels, [
      { productId: 'featured_agency_28days', price: 20, highlighted: false },
      { productId: 'featured_agency_7days', price: 5, features: ['A'], badge: 'NEW' },
      { productId: 'featured_agency_30days', price: 1 },
    ]);
    expect(plans[28]).toMatchObject({ price: 20, badge: 'POP', highlighted: false, features: [] });
    expect(plans[7]).toMatchObject({ price: 5, badge: 'NEW', features: ['A'] });
    expect(plans[30]).toBeUndefined();
  });

  it('which products are plans; when subscribing is possible', () => {
    expect([{ productId: 'featured_agency_7days' }, { productId: 'pro' }, {}].map(isFeaturedProduct)).toEqual([true, false, false]);
    expect([isFreeWithCoupon(true, 0), isFreeWithCoupon(true, 5), isFreeWithCoupon(false, 0), isFreeWithCoupon(true, null)])
      .toEqual([true, false, false, false]);
  });
});
