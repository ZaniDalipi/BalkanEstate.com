import { describe, expect, it } from 'vitest';
import { AGENCY_AGENT_PLAN, FREE_PLAN, buildPlans, enterpriseMaxAgents, mergeProductLists, productToPlan } from '../domain/plans';
import {
  currentProductValues, effectivePlanKey, formatSubscriptionDate, isYearlyProduct, statusColor, subscriptionDetails, subscriptionStanding,
} from '../domain/subscriptionDetails';
import { upgradeOptions, upgradePrice } from '../domain/upgrades';
import { toUpgradeCards } from '../domain/upgradeCards';
import { listingUsage } from '../domain/listingUsage';
import { noSubscriptionBenefits } from '../domain/noSubscriptionOffer';
import { teamCodeCounts, toAgencyTeamData } from '../domain/agencyTeam';
import { daysSince, expiredDialogPhase } from '../domain/expiryReminders';
import { isYearlyOrAnnual, productLabel } from '../domain/productLabels';
import type { ProductData, SubscriptionData } from '../domain/subscriptionTypes';

const product = (productId: string, over: Partial<ProductData> = {}): ProductData => ({
  id: productId, productId, name: productId, price: 20, currency: 'EUR', billingPeriod: 'monthly',
  features: ['f'], targetRole: 'seller', displayOrder: 1, highlighted: false, ...over,
});
const sub = (over: Partial<SubscriptionData> = {}): SubscriptionData => ({
  _id: 's', userId: 'u', store: 'web', productId: 'pro_monthly', startDate: '2026-06-01T00:00:00Z',
  renewalDate: '2026-07-01T00:00:00Z', expirationDate: '2026-07-01T00:00:00Z', status: 'active', autoRenewing: true,
  price: 30, currency: 'EUR', isAcknowledged: true, createdAt: '', updatedAt: '', ...over,
});
const NOW = new Date('2026-06-11T00:00:00Z');

describe('plans', () => {
  it('maps a product with its tier, colours and limits; -1 is unlimited', () => {
    const plan = productToPlan(product('pro_yearly', { billingPeriod: 'yearly', savedSearchesLimit: -1, aiMessagesLimit: 10 }));
    expect(plan).toMatchObject({ period: 'year', periodMonths: 12, tier: 2, listingLimit: 250, savedSearchesLimit: 'unlimited', aiMessagesLimit: 10, analyticsLevel: 'advanced', supportType: 'priority' });
    expect(productToPlan(product('mystery', { billingPeriod: 'weekly' }))).toMatchObject({ period: 'weekly', periodMonths: 0.25, tier: 0, listingLimit: 3, analyticsLevel: 'basic', supportType: 'email' });
    expect(productToPlan(product('agency_yearly')).analyticsLevel).toBe('full');
  });

  it('keeps the free and agency-agent fallbacks unless a product replaces them', () => {
    expect(buildPlans([])).toEqual({ free: FREE_PLAN, agency_agent_yearly: AGENCY_AGENT_PLAN });
    expect(buildPlans([product('agency_agent_yearly', { name: 'From DB' })]).agency_agent_yearly.name).toBe('From DB');
  });

  it('merges the role lists, the first list winning a repeated id', () => {
    const merged = mergeProductLists([[product('a', { name: 'seller' })], [product('a', { name: 'buyer' }), product('b')], [product('b', { name: 'agent' })]]);
    expect(merged.map((p) => `${p.productId}:${p.name}`)).toEqual(['a:seller', 'b:b']);
  });

  it('team size is the enterprise agent slots plus the owner', () => {
    expect(enterpriseMaxAgents([])).toBe(6);
    expect(enterpriseMaxAgents([product('seller_enterprise_yearly', { teamMembersLimit: 9 })])).toBe(10);
  });
});

describe('subscription details', () => {
  const plans = buildPlans([product('pro_monthly', { price: 30 })]);

  it('counts calendar days and the value left', () => {
    const d = subscriptionDetails(sub(), plans, false, NOW);
    expect(d).toMatchObject({ totalDays: 30, daysUsed: 10, daysRemaining: 20, isActive: true, isExpired: false, isCoupon: false });
    expect(d.remainingValue).toBeCloseTo(20);
  });

  it('shows the enterprise plan to agency creators and spots coupon plans', () => {
    expect(effectivePlanKey('agency_agent_yearly', true)).toBe('agency_yearly');
    expect(effectivePlanKey(undefined, false)).toBe('free');
    expect(subscriptionDetails(sub({ price: 0 }), plans, false, NOW).isCoupon).toBe(true);
    expect(subscriptionDetails(sub({ productId: 'free', price: 0 }), plans, false, NOW).isCoupon).toBe(false);
  });

  it('a cancelled plan still running is not the no-subscription case', () => {
    const running = sub({ status: 'canceled' });
    expect(subscriptionStanding(running, subscriptionDetails(running, plans, false, NOW))).toEqual({ isPendingCancellation: false, isCancelledButActive: true, showNoSubscription: false });
    const ended = sub({ status: 'canceled', expirationDate: '2026-06-05T00:00:00Z' });
    expect(subscriptionStanding(ended, subscriptionDetails(ended, plans, false, NOW)).showNoSubscription).toBe(true);
    expect(subscriptionStanding(null, null).showNoSubscription).toBe(true);
  });

  it('reads the product limits for the enterprise product first', () => {
    const values = currentProductValues(sub({ productId: 'agency_agent_yearly' }), [product('agency_yearly', { listingsLimit: 750 }), product('agency_agent_yearly', { listingsLimit: 30 })], true);
    expect(values?.listingsLimit).toBe(750);
    expect(currentProductValues(sub({ productId: 'nope' }), [], false)).toBeNull();
  });

  it('formats and colours', () => {
    expect(isYearlyProduct('pro_yearly')).toBe(true);
    expect(statusColor('grace')).toBe('bg-yellow-100 text-yellow-800');
    expect(statusColor(undefined)).toBe('bg-gray-100 text-gray-800');
    expect(formatSubscriptionDate(null)).toBe('N/A');
    expect(formatSubscriptionDate(new Date('2026-06-01T12:00:00Z'))).toBe('June 1, 2026');
  });
});

describe('upgrades', () => {
  const plans = buildPlans([product('pro_monthly', { price: 30 }), product('pro_yearly', { price: 200, billingPeriod: 'yearly' }), product('agency_yearly', { price: 900 }), product('buyer_monthly')]);
  const details = subscriptionDetails(sub(), plans, false, NOW);

  it('credits the value left, capped at half the new price', () => {
    expect(upgradePrice(details, plans, 'pro_yearly')).toMatchObject({ originalPrice: 200, finalPrice: 180, savings: 'You save €20.00 from your current plan!' });
    const cheap = buildPlans([product('pro_monthly', { price: 30 }), product('pro_yearly', { price: 10 })]);
    expect(upgradePrice(subscriptionDetails(sub(), cheap, false, NOW), cheap, 'pro_yearly').discount).toBe(5);
    expect(upgradePrice(subscriptionDetails(sub({ price: 0 }), plans, false, NOW), plans, 'pro_yearly').finalPrice).toBe(200);
    expect(upgradePrice(null, plans, 'pro_yearly').finalPrice).toBe(0);
  });

  it('offers sellers higher seller plans; buyers also same-tier seller plans and enterprise', () => {
    expect(upgradeOptions(details, plans, true, { primaryRole: 'private_seller' }).map((o) => o.key)).toEqual(['pro_yearly']);
    const buyer = subscriptionDetails(sub({ productId: 'buyer_monthly' }), plans, false, NOW);
    expect(upgradeOptions(buyer, plans, true, { primaryRole: 'buyer' }).map((o) => o.key)).toEqual(['pro_monthly', 'pro_yearly', 'agency_yearly']);
    expect(upgradeOptions(buyer, plans, true, { primaryRole: 'buyer', agencyId: 'a' }).map((o) => o.key)).toEqual(['pro_monthly', 'pro_yearly']);
    expect(upgradeOptions(details, plans, false, null)).toEqual([]);
  });

  it('turns offers into cards, enterprise with the agency features', () => {
    const cards = toUpgradeCards(upgradeOptions(subscriptionDetails(sub({ productId: 'buyer_monthly' }), plans, false, NOW), plans, true, { primaryRole: 'buyer' }), [product('agency_yearly', { listingsLimit: 500 })], null);
    expect(cards.map((c) => [c.key, c.isEnterprise, c.period])).toEqual([['pro_monthly', false, 'month'], ['pro_yearly', false, 'year'], ['agency_yearly', true, 'month']]);
    // Listing numbers come from the product (main 99fd66c2d).
    expect(cards[2].features[0]).toBe('500 listings per month');
    expect(cards[2].listingsLimit).toBe(500);
    expect(toUpgradeCards([{ key: 'x', plan: FREE_PLAN, pricing: { originalPrice: 1, discount: 0, finalPrice: -1, savings: '' } }], [], null)).toEqual([]);
  });
});

describe('listing usage', () => {
  it('takes the first limit that is set and counts by period', () => {
    expect(listingUsage({ listingsLimit: 10, listingsCreatedThisMonth: 8 }, null, 3)).toMatchObject({ limit: 10, used: 8, remaining: 2, barColor: 'bg-amber-500', canRequestMore: true });
    expect(listingUsage(undefined, { listingsLimit: 40 }, 3).limit).toBe(40);
    expect(listingUsage(undefined, null, 0).limit).toBe(30);
    // Every plan counts the listings created this month (main 99fd66c2d dropped the yearly count).
    expect(listingUsage({ listingsCreatedThisMonth: 5, listingsLimit: 5 }, null, 3)).toMatchObject({ used: 5, isOverLimit: true, barColor: 'bg-red-500', canRequestMore: true });
  });
});

describe('no-subscription offer', () => {
  it('uses the featured product, or the fixed lists', () => {
    expect(noSubscriptionBenefits([], true)[0]).toBe('Instant Property Alerts');
    expect(noSubscriptionBenefits([product('seller_x', { billingPeriod: 'yearly', listingsLimit: 9, features: ['{listingsLimit} homes'] })], false)).toEqual(['9 homes']);
  });
});

describe('agency team', () => {
  it('builds the team data and the code counts', () => {
    const team = toAgencyTeamData({ _id: 7, agents: [1, 2] }, null, 6);
    expect(team).toEqual({ agencyId: '7', invitationCode: '', totalAgents: 2, maxAgents: 6, agentCoupons: null, promotionCoupons: null });
    expect(teamCodeCounts(team)).toEqual({ total: 5, used: 0, remaining: 5, percent: 0 });
  });
});

describe('expiry reminders', () => {
  it('shows the expired dialog at most three times', () => {
    expect([expiredDialogPhase(0, 0), expiredDialogPhase(1, 2), expiredDialogPhase(1, 3), expiredDialogPhase(2, 7), expiredDialogPhase(3, 99)]).toEqual([1, null, 2, 3, null]);
    expect(daysSince('2026-06-08T00:00:00Z', NOW.getTime())).toBe(3);
    expect(daysSince('2026-06-20T00:00:00Z', NOW.getTime())).toBe(0);
    expect(productLabel('pro_yearly')).toBe('pro yearly');
    expect(isYearlyOrAnnual('x_annual')).toBe(true);
  });
});
