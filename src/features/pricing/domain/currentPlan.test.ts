/** Which plans can be bought from the pricing page. */
import { describe, expect, it } from 'vitest';
import type { User } from '@/types';
import { cannotBuy, currentPlanLevel, isCurrentPlan } from './currentPlan';

const NOW = new Date('2027-01-10T12:00:00Z');
const has = (subscriptionPlan: string, tier: string, more: object = {}) =>
  ({ subscriptionPlan, subscriptionStatus: 'active', subscription: { tier, status: 'active' }, ...more }) as unknown as User;
const PRODUCTS = ['seller_pro_monthly', 'seller_pro_yearly', 'seller_enterprise_yearly'];
const closedTo = (user: User | null) => PRODUCTS.filter((id) => cannotBuy(user, id, NOW));

describe('plans that can be bought', () => {
  it('are the ones above the plan somebody has', () => {
    expect(closedTo(null)).toEqual([]);
    expect(closedTo(has('pro_monthly', 'pro'))).toEqual(['seller_pro_monthly']);
    expect(closedTo(has('pro_yearly', 'pro'))).toEqual(['seller_pro_monthly', 'seller_pro_yearly']);
    expect(closedTo(has('agency_yearly', 'agency_owner'))).toEqual(PRODUCTS);
  });

  it('are all of them for an agent with a code of an agency, who bought none', () => {
    const coded = has('agency_agent_yearly', 'agency_agent');
    expect(closedTo(coded)).toEqual([]);
    expect(PRODUCTS.some((id) => isCurrentPlan(coded, id, NOW))).toBe(false);
  });

  it("show an owner's plan as theirs, and not Pro", () => {
    expect(PRODUCTS.filter((id) => isCurrentPlan(has('agency_yearly', 'agency_owner'), id, NOW))).toEqual(['seller_enterprise_yearly']);
  });

  it('are open again after a plan was cancelled or ended, but not in the days to pay late', () => {
    expect(currentPlanLevel(has('pro_yearly', 'pro', { subscriptionStatus: 'canceled' }), NOW)).toBe(0);
    const over = { subscriptionExpiresAt: '2027-01-09T12:00:00Z' };
    expect(currentPlanLevel(has('pro_yearly', 'pro', over), NOW)).toBe(0);
    expect(currentPlanLevel(has('pro_yearly', 'pro', { ...over, subscriptionStatus: 'grace' }), NOW)).toBe(2);
  });

  it('leave Buyer Pro and Pro next to each other', () => {
    const buyer = has('buyer_pro_monthly', 'buyer');
    expect(closedTo(buyer)).toEqual([]);
    expect([cannotBuy(buyer, 'buyer_pro_monthly', NOW), cannotBuy(has('pro_yearly', 'pro'), 'buyer_pro_monthly', NOW)]).toEqual([true, false]);
  });
});
