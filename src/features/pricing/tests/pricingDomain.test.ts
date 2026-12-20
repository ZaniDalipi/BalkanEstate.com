import { describe, expect, it } from 'vitest';
import { choosePlan } from '../domain/planSelection';
import { currentSellerPlanLevel, isActivePlan, isAgent, isPlanDisabled, productPlanLevel } from '../domain/planLevels';
import { agencyCheckout, agencyPrice, offerCheckout, offerPrice, promotionCheckout, promotionPrice, tierLabel } from '../domain/promotionPricing';
import { activeGameDiscount, discounted, gameCodeApplies } from '../domain/gameDiscount';
import { badgeColor, billingLabel, checkoutRole, formatLimit, offerFromSearch, tabFromSearch } from '../domain/pricingFormat';
import { planProducts, productsForRole, splitPromotionPlans } from '../domain/productCatalogue';
import { daysLeft, offerColorPreset } from '../domain/offerColors';
import { agencyColorPreset } from '../domain/agencyPlanColors';
import type { Product, PromotionPlan, PricingUser } from '../domain/pricingTypes';

const NOW = new Date('2026-06-01T12:00:00Z');
const product = (productId: string, over: Partial<Product> = {}): Product => ({
  id: productId, productId, name: productId, price: 10, currency: 'EUR', features: [], targetRole: 'seller', displayOrder: 1, ...over,
});
const plan = (over: Partial<PromotionPlan>): PromotionPlan => ({
  id: 'p', name: 'Plan', tier: 'featured', category: 'listing', features: [], pricing: {}, isActive: true, ...over,
});
const seller = (over: Partial<PricingUser> = {}): PricingUser => ({ role: 'private_seller', subscriptionStatus: 'active', ...over });

describe('planLevels', () => {
  it('ranks products on the seller ladder', () => {
    expect(['seller_enterprise_yearly', 'seller_pro_yearly', 'seller_pro_monthly', 'buyer_pro_monthly', 'addon'].map(productPlanLevel))
      .toEqual([3, 2, 1, 0, 0]);
  });

  it('reads the running plan from the plan name or the tier', () => {
    expect(currentSellerPlanLevel(seller({ subscriptionPlan: 'seller_pro_monthly' }), NOW)).toBe(1);
    expect(currentSellerPlanLevel(seller({ subscriptionPlan: 'SELLER_PRO_YEARLY' }), NOW)).toBe(2);
    expect(currentSellerPlanLevel(seller({ subscription: { tier: 'agency_owner' } }), NOW)).toBe(3);
    expect(currentSellerPlanLevel(seller({ subscriptionPlan: 'buyer_monthly' }), NOW)).toBe(0);
    expect(currentSellerPlanLevel(null, NOW)).toBe(0);
  });

  it('ignores cancelled, expired, lapsed and inactive subscriptions, but not grace', () => {
    expect(currentSellerPlanLevel(seller({ subscriptionPlan: 'pro_yearly', subscriptionStatus: 'canceled' }), NOW)).toBe(0);
    expect(currentSellerPlanLevel(seller({ subscriptionPlan: 'pro_yearly', subscriptionExpiresAt: '2026-05-01' }), NOW)).toBe(0);
    expect(currentSellerPlanLevel(seller({ subscriptionPlan: 'pro_yearly', subscriptionStatus: undefined }), NOW)).toBe(0);
    expect(currentSellerPlanLevel(seller({ subscriptionPlan: 'pro_yearly', subscriptionStatus: 'grace', subscriptionExpiresAt: '2026-05-01' }), NOW)).toBe(2);
    expect(currentSellerPlanLevel({ subscription: { status: 'trial', plan: 'pro_monthly' } }, NOW)).toBe(1);
  });

  it('marks the active plan and disables it and lower plans', () => {
    const u = seller({ subscriptionPlan: 'seller_pro_yearly' });
    expect(isActivePlan(u, 'seller_pro_yearly', NOW)).toBe(true);
    expect(isActivePlan(u, 'seller_pro_monthly', NOW)).toBe(false);
    expect(isPlanDisabled(u, 'seller_pro_monthly', NOW)).toBe(true);
    expect(isPlanDisabled(u, 'seller_enterprise_yearly', NOW)).toBe(false);
    const buyer = seller({ role: 'buyer', subscriptionPlan: 'buyer_monthly' });
    expect(isActivePlan(buyer, 'buyer_monthly', NOW)).toBe(true);
    expect(isPlanDisabled(buyer, 'buyer_monthly', NOW)).toBe(true);
  });

  it('knows an agent by role, available roles, agent id or licence', () => {
    expect([{ role: 'agent' }, { availableRoles: ['agent'] }, { agentId: 'a' }, { licenseNumber: 'L' }, { role: 'buyer' }].map((u) => isAgent(u)))
      .toEqual([true, true, true, true, false]);
    expect(isAgent(null)).toBe(false);
  });
});

describe('choosePlan', () => {
  it('asks a visitor to sign in', () => {
    expect(choosePlan(null, product('seller_pro_monthly'), NOW)).toEqual({ kind: 'signIn' });
  });

  it('keeps buyer and seller plans to their roles', () => {
    expect(choosePlan(seller(), product('buyer_monthly'), NOW)).toMatchObject({ kind: 'notice', notice: { titleKey: 'pricing:role.buyerPlanOnly' } });
    expect(choosePlan({ role: 'buyer' }, product('seller_pro_monthly'), NOW)).toMatchObject({ kind: 'notice', notice: { titleKey: 'pricing:role.sellerPlanOnly' } });
  });

  it('opens the checkout with the plan and its interval', () => {
    expect(choosePlan({ role: 'buyer' }, product('buyer_monthly', { name: 'B', price: 5 }), NOW))
      .toEqual({ kind: 'checkout', plan: { name: 'B', price: 5, interval: 'month', productId: 'buyer_monthly' } });
    expect(choosePlan(seller(), product('seller_pro_yearly', { billingPeriod: 'yearly' }), NOW))
      .toMatchObject({ kind: 'checkout', plan: { interval: 'year' } });
  });

  it('sends Enterprise through the agent and agency checks', () => {
    const ent = product('seller_enterprise_yearly');
    expect(choosePlan(seller(), ent, NOW)).toMatchObject({ kind: 'notice', notice: { type: 'warning', goTo: 'profile' } });
    expect(choosePlan({ role: 'agent', agencyId: 'x' }, ent, NOW)).toMatchObject({ kind: 'notice', notice: { goTo: 'agency' } });
    expect(choosePlan({ role: 'agent' }, ent, NOW)).toEqual({ kind: 'enterpriseDialog' });
  });

  it('refuses downgrades and the same plan', () => {
    expect(choosePlan(seller({ subscriptionPlan: 'enterprise' }), product('seller_enterprise_yearly'), NOW))
      .toMatchObject({ notice: { titleKey: 'pricing:upgrade.alreadyEnterprise' } });
    expect(choosePlan(seller({ subscriptionPlan: 'pro_yearly' }), product('seller_pro_yearly'), NOW))
      .toMatchObject({ notice: { titleKey: 'pricing:upgrade.yearlyActive' } });
    expect(choosePlan(seller({ subscriptionPlan: 'pro_monthly' }), product('seller_pro_monthly'), NOW))
      .toMatchObject({ notice: { titleKey: 'pricing:upgrade.monthlyActive' } });
  });
});

describe('promotionPricing', () => {
  const plans = [plan({ tier: 'featured', pricing: { duration30: 31 } }), plan({ tier: 'featured', category: 'agency', name: 'Agency Star', pricing: { duration14: 15 } })];

  it('prices from the plan, else the built-in table, else 0', () => {
    expect(promotionPrice(plans, 'featured', 30)).toBe(31);
    expect(promotionPrice(plans, 'featured', 7)).toBe(9);
    expect(promotionPrice([], 'premium', 90)).toBe(229);
    expect(promotionPrice([], 'gold', 30)).toBe(0);
    expect(agencyPrice([plans[1]], 'featured', 14)).toBe(15);
    expect(agencyPrice([], 'featured', 90)).toBe(49.99);
  });

  it('prices an offer at the duration, else 30, else 7 days', () => {
    expect(offerPrice({ duration7: 1, duration30: 3, duration90: 9 }, 90)).toBe(9);
    expect(offerPrice({ duration7: 1, duration30: 3 }, 90)).toBe(3);
    expect(offerPrice({ duration7: 1 }, 90)).toBe(1);
    expect(offerPrice({}, 90)).toBe(0);
  });

  it('builds the checkout names and product ids', () => {
    expect(tierLabel('highlight')).toBe('Highlight');
    expect(promotionCheckout(plans, 'featured', 30)).toEqual({ name: 'Featured Promotion - 30 days', price: 31, interval: 'once', productId: 'listing_promo_featured_30days' });
    expect(offerCheckout(plan({ id: 'o9', name: 'Deal', pricing: { duration7: 2 } }), 7)).toEqual({ name: 'Deal - 7 days', price: 2, interval: 'once', productId: 'special_offer_o9_7days' });
    expect(agencyCheckout([plans[1]], 'featured', 14)).toEqual({ name: 'Agency Star - 2 Weeks', price: 15, interval: 'once', productId: 'featured_agency_14days' });
    expect(agencyCheckout([], 'featured', 90).name).toBe('Featured Agency - 90 Days');
  });
});

describe('gameDiscount', () => {
  it('keeps a won code while it is valid', () => {
    expect(activeGameDiscount({ code: 'W', proYearly: 20 }, NOW)).toEqual({ code: 'W', percent: 20, validUntil: undefined });
    expect(activeGameDiscount({ code: 'W', proYearly: 20, validUntil: '2026-07-01' }, NOW)?.code).toBe('W');
    expect(activeGameDiscount({ code: 'W', proYearly: 20, validUntil: '2026-05-01' }, NOW)).toBeNull();
    expect(activeGameDiscount({ proYearly: 20 }, NOW)).toBeNull();
    expect(activeGameDiscount(null, NOW)).toBeNull();
  });

  it('applies to the Pro and Enterprise seller plans only, with the backend rounding', () => {
    const d = activeGameDiscount({ code: 'W', proYearly: 20 }, NOW);
    expect(gameCodeApplies(d, 'seller_pro_yearly')).toBe(true);
    expect(gameCodeApplies(d, 'buyer_monthly')).toBe(false);
    expect(gameCodeApplies(null, 'seller_pro_yearly')).toBe(false);
    expect(discounted(99.99, 15)).toBe(84.99);
    expect(discounted(20, 0)).toBe(20);
  });
});

describe('pricingFormat', () => {
  it('formats limits, badges, billing and the checkout role', () => {
    expect([formatLimit(undefined), formatLimit(-1), formatLimit(0), formatLimit(12)]).toEqual(['0', 'Unlimited', '0', '12']);
    expect([badgeColor('red'), badgeColor('green'), badgeColor('amber'), badgeColor('purple')]).toEqual(['bg-red-500', 'bg-green-500', 'bg-amber-500', 'bg-primary']);
    expect([billingLabel('yearly'), billingLabel('weekly'), billingLabel(undefined)]).toEqual(['/year', '/week', '']);
    expect([checkoutRole(null), checkoutRole({ role: 'buyer' }), checkoutRole({ role: 'agent' })]).toEqual(['private_seller', 'private_seller', 'agent']);
  });

  it('reads the tab and the offer from the query string', () => {
    expect(['?tab=buyer', '?tab=agency', '?tab=x', ''].map(tabFromSearch)).toEqual(['buyer', 'agency', 'seller', 'seller']);
    expect(offerFromSearch('?offer=o1')).toBe('o1');
    expect(offerFromSearch('?offer=')).toBeNull();
  });
});

describe('productCatalogue', () => {
  it('narrows to a role, picks the plan cards and splits the promotion plans', () => {
    const all = [product('seller_pro_monthly'), product('seller_pro_yearly'), product('seller_enterprise_yearly'), product('buyer_x', { targetRole: 'buyer' }), product('any', { targetRole: 'all' })];
    expect(productsForRole(all, 'buyer').map((p) => p.productId)).toEqual(['buyer_x', 'any']);
    const picked = planProducts(productsForRole(all, 'buyer'), all);
    expect(picked.enterpriseProduct?.productId).toBe('seller_enterprise_yearly');
    expect(picked.buyerProduct?.productId).toBe('buyer_x');
    expect(planProducts(all, all).sellerProducts.map((p) => p.productId)).toEqual(['seller_pro_yearly', 'seller_pro_monthly']);
    const split = splitPromotionPlans([plan({ id: 'a' }), plan({ id: 'b', category: 'agency' }), plan({ id: 'c', isSpecialOffer: true })]);
    expect([split.listingPromotionPlans, split.agencyFeaturePlans, split.specialOffers].map((l) => l.map((p) => p.id))).toEqual([['a'], ['b'], ['c']]);
  });
});

describe('card colours and the countdown', () => {
  it('maps the admin colour to a preset', () => {
    expect(offerColorPreset({ gradientFrom: 'from-slate-800' }).priceText).toBe('text-amber-400');
    expect(offerColorPreset({ gradientFrom: 'from-blue-500' }).priceText).toBe('text-cyan-600');
    expect(offerColorPreset(undefined).priceText).toBe('text-rose-600');
    expect(agencyColorPreset({ gradientFrom: 'from-emerald-400' }).price).toBe('text-green-600');
    expect(agencyColorPreset(undefined).price).toBe('text-amber-600');
  });

  it('counts whole days left, never below zero', () => {
    const now = NOW.getTime();
    expect(daysLeft(undefined, now)).toBeNull();
    expect(daysLeft('2026-06-02T00:00:00Z', now)).toBe(1);
    expect(daysLeft('2026-06-04T12:00:00Z', now)).toBe(3);
    expect(daysLeft('2026-05-01T00:00:00Z', now)).toBe(0);
  });
});
