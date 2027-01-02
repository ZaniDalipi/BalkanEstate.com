import { describe, expect, it } from 'vitest';
import { planProductId } from '../domain/checkout';

describe('planProductId', () => {
  it('keeps the product the caller names', () => expect(planProductId('Seller Pro', 'month', 'pro_yearly')).toBe('pro_yearly'));

  it('only falls back to products that are sold', () => {
    expect(planProductId('Buyer Pro', 'month')).toBe('buyer_monthly');
    expect(planProductId('Buyer Pro', 'year')).toBe('buyer_monthly');
    expect(planProductId('Seller Pro', 'month')).toBe('seller_pro_monthly');
    expect(planProductId('Agent Pro', 'year')).toBe('seller_pro_yearly');
    expect(planProductId('Seller Enterprise', 'year')).toBe('seller_enterprise_yearly');
  });

  it('gives the same product each time', () => expect(planProductId('Enterprise', 'year')).toBe(planProductId('Enterprise', 'year')));
});
