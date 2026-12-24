/**
 * Characterization tests for the pricing page's state hook, written before the
 * P3-B8b-3 split and kept unchanged after it (only the import path follows the move).
 *
 * They pin the requests (the product catalogue, the promotion plans and, on the
 * listing tab for a signed-in user, their listings), the tab and offer read from the
 * URL, the products each tab shows, the plan-selection rules (sign-in, role, upgrade
 * path, Enterprise checks), the checkout hand-off for subscriptions, listing
 * promotions, special offers and agency featuring, the payment result alerts, and the
 * "active plan" / "disabled plan" rules. The network is stubbed at `fetch`.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { usePricingPage, formatLimit, GAME_DISCOUNT_PLANS } from '@/src/features/pricing/presentation/hooks/usePricingPage';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { dialogsDirect, recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

type TestUser = Record<string, unknown> & { id: string; role?: string };

const h = vi.hoisted(() => ({
  user: null as null | Record<string, unknown>,
  discount: null as null | { code: string; proYearly: number; validUntil?: string },
  dispatch: vi.fn(),
  checkAuthStatus: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({
    state: { currentUser: h.user, isAuthenticated: !!h.user, activeDiscount: h.discount },
    dispatch: h.dispatch,
    checkAuthStatus: h.checkAuthStatus,
  }),
}));
vi.mock('@/src/app/router/navigation', () => ({ navigate: (...args: unknown[]) => h.navigate(...args), goBack: vi.fn() }));

type Sent = { method: string; path: string; auth: string | null };
let sent: Sent[] = [];
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const product = (productId: string, over: Record<string, unknown> = {}) => ({
  id: productId, productId, name: productId, price: 20, currency: 'EUR', billingPeriod: 'monthly',
  features: [], targetRole: 'seller', displayOrder: 1, ...over,
});
const PRODUCTS = [
  product('seller_pro_monthly', { name: 'Pro Monthly' }),
  product('seller_pro_yearly', { name: 'Pro Yearly', price: 200, billingPeriod: 'yearly' }),
  product('seller_enterprise_yearly', { name: 'Enterprise', price: 1000, billingPeriod: 'yearly' }),
  product('buyer_pro_monthly', { name: 'Buyer', price: 5, targetRole: 'buyer' }),
  product('everyone_addon', { targetRole: 'all' }),
];
const plan = (over: Record<string, unknown>) => ({ id: 'p', name: 'Plan', tier: 'featured', category: 'listing', features: [], pricing: {}, isActive: true, ...over });
const PLANS = [
  plan({ id: 'l1', tier: 'featured', pricing: { duration7: 10, duration30: 30, duration90: 70 } }),
  plan({ id: 'l2', tier: 'premium', pricing: { duration30: 111 } }),
  plan({ id: 'a1', tier: 'featured', category: 'agency', name: 'Featured Agency Plus', pricing: { duration28: 25.5 } }),
  plan({ id: 'o1', name: 'Summer deal', isSpecialOffer: true, pricing: { duration7: 3, duration30: 9 } }),
];

const listingsReply: unknown = { properties: [{ _id: 'L1', title: 'Flat', price: 100, images: ['a.jpg'] }, { id: 'L2' }] };

beforeEach(() => {
  sent = [];
  h.user = null;
  h.discount = null;
  h.dispatch = vi.fn();
  h.checkAuthStatus = vi.fn(async () => undefined);
  h.navigate = vi.fn();
  window.history.replaceState(null, '', '/pricing');
  vi.spyOn(tokenService, 'getAccessToken').mockImplementation(() => (h.user ? 'test-token' : null));
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '') + url.search;
    const method = (init?.method ?? 'GET').toUpperCase();
    sent.push({ method, path, auth: new Headers(init?.headers).get('Authorization') });
    if (path === '/products') return json({ products: PRODUCTS });
    if (path === '/promotion-plans') return json({ plans: PLANS });
    if (path === '/properties/my/listings') return json(listingsReply);
    return json({});
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
async function setup() {
  const view = renderHook(() => usePricingPage(), { wrapper });
  await waitFor(() => expect(view.result.current.loading).toBe(false));
  await waitFor(() => expect(view.result.current.loadingPlans).toBe(false));
  return view;
}
const alerts = () => h.dispatch.mock.calls.map(([a]) => a).filter((a) => a.type === 'SHOW_ALERT').map((a) => a.payload);
const active = (over: Record<string, unknown>): TestUser => ({ id: 'u1', role: 'private_seller', subscriptionStatus: 'active', ...over });

describe('usePricingPage: requests and data', () => {
  it('asks for the whole catalogue and the promotion plans once, and no listings for a visitor', async () => {
    const { result } = await setup();
    expect(sent.map((s) => `${s.method} ${s.path}`).sort()).toEqual(['GET /products', 'GET /promotion-plans']);
    expect(result.current.activeTab).toBe('seller');
    expect(result.current.products.map((p) => p.productId)).toEqual([
      'seller_pro_monthly', 'seller_pro_yearly', 'seller_enterprise_yearly', 'everyone_addon',
    ]);
    expect(result.current.enterpriseProduct?.productId).toBe('seller_enterprise_yearly');
    expect(result.current.proYearlyProduct?.productId).toBe('seller_pro_yearly');
    expect(result.current.proMonthlyProduct?.productId).toBe('seller_pro_monthly');
    expect(result.current.buyerProduct).toBeUndefined();
    expect(result.current.sellerProducts.map((p) => p.productId)).toEqual(['seller_pro_yearly', 'seller_pro_monthly']);
    expect(result.current.agencyFeaturePlans.map((p) => p.id)).toEqual(['a1']);
    expect(result.current.specialOffers.map((p) => p.id)).toEqual(['o1']);
    expect(result.current.error).toBeNull();
  });

  it('narrows the products to the buyer tab and keeps Enterprise from the full catalogue', async () => {
    const { result } = await setup();
    act(() => result.current.setActiveTab('buyer'));
    expect(result.current.products.map((p) => p.productId)).toEqual(['buyer_pro_monthly', 'everyone_addon']);
    expect(result.current.buyerProduct?.productId).toBe('buyer_pro_monthly');
    expect(result.current.enterpriseProduct?.productId).toBe('seller_enterprise_yearly');
    expect(sent.filter((s) => s.path === '/products')).toHaveLength(1);
  });

  it('reads the tab and the special offer from the URL', async () => {
    window.history.replaceState(null, '', '/pricing?tab=agency&offer=o1');
    const { result } = await setup();
    expect(result.current.activeTab).toBe('agency');
    expect(result.current.selectedOfferId).toBe('o1');
  });

  it('ignores an unknown tab in the URL', async () => {
    window.history.replaceState(null, '', '/pricing?tab=nope');
    const { result } = await setup();
    expect(result.current.activeTab).toBe('seller');
    expect(result.current.selectedOfferId).toBeNull();
  });

  it('loads a signed-in user\'s listings on the listing tab, with their token, and maps them', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    window.history.replaceState(null, '', '/pricing?tab=listing');
    const { result } = await setup();
    await waitFor(() => expect(result.current.userListings).toHaveLength(2));
    const req = sent.find((s) => s.path === '/properties/my/listings');
    expect(req?.auth).toBe('Bearer test-token');
    expect(result.current.userListings).toEqual([
      { id: 'L1', address: 'Flat', price: 100, imageUrl: 'a.jpg' },
      { id: 'L2', address: 'No address', price: 0, imageUrl: '' },
    ]);
  });

  it('does not ask for listings on other tabs', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    await setup();
    expect(sent.some((s) => s.path === '/properties/my/listings')).toBe(false);
  });
});

describe('usePricingPage: choosing a subscription plan', () => {
  const pick = async (productId: string) => {
    const view = await setup();
    const p = view.result.current.products.concat(PRODUCTS as never).find((x) => x.productId === productId)!;
    act(() => view.result.current.handlePlanSelection(p));
    return view;
  };

  it('asks a visitor to sign in and remembers the plan', async () => {
    await pick('seller_pro_yearly');
    expect(h.dispatch.mock.calls.map(([a]) => a)).toEqual([
      { type: 'SET_PENDING_SUBSCRIPTION', payload: { planName: 'Pro Yearly', planPrice: 200, planInterval: 'year', modalType: 'seller' } },
      { type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } },
    ]);
  });

  it('tells a seller the buyer plan is for buyers', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    const { result } = await pick('buyer_pro_monthly');
    expect(alerts()).toEqual([{ type: 'info', title: 'pricing:role.buyerPlanOnly', message: 'pricing:role.buyerPlanOnlyMessage' }]);
    expect(result.current.showPaymentWindow).toBe(false);
  });

  it('tells a buyer the seller plans are for sellers and agents', async () => {
    h.user = { id: 'u1', role: 'buyer' };
    await pick('seller_pro_monthly');
    expect(alerts()[0].title).toBe('pricing:role.sellerPlanOnly');
  });

  it('opens the checkout for a seller with no plan', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    const { result } = await pick('seller_pro_yearly');
    expect(result.current.showPaymentWindow).toBe(true);
    expect(result.current.selectedPlan).toEqual({ name: 'Pro Yearly', price: 200, interval: 'year', productId: 'seller_pro_yearly' });
  });

  it('lets a buyer open the checkout for the buyer plan', async () => {
    h.user = { id: 'u1', role: 'buyer' };
    const { result } = await pick('buyer_pro_monthly');
    expect(result.current.selectedPlan).toEqual({ name: 'Buyer', price: 5, interval: 'month', productId: 'buyer_pro_monthly' });
  });

  it('enforces monthly → yearly → enterprise', async () => {
    h.user = active({ subscriptionPlan: 'seller_pro_monthly' });
    let view = await pick('seller_pro_monthly');
    expect(alerts()[0].title).toBe('pricing:upgrade.monthlyActive');
    view.unmount();

    h.dispatch.mockClear();
    view = await pick('seller_pro_yearly');
    expect(alerts()).toEqual([]);
    expect(view.result.current.selectedPlan?.productId).toBe('seller_pro_yearly');
    view.unmount();

    h.user = active({ subscriptionPlan: 'seller_pro_yearly' });
    h.dispatch.mockClear();
    view = await pick('seller_pro_monthly');
    expect(alerts()[0].title).toBe('pricing:upgrade.yearlyActive');
    view.unmount();

    h.user = active({ subscriptionPlan: 'seller_enterprise_yearly' });
    h.dispatch.mockClear();
    await pick('seller_enterprise_yearly');
    expect(alerts()[0].title).toBe('pricing:upgrade.alreadyEnterprise');
  });

  it('treats a cancelled, expired or lapsed plan as no plan', async () => {
    h.user = active({ subscriptionPlan: 'seller_pro_yearly', subscriptionStatus: 'canceled' });
    let view = await pick('seller_pro_monthly');
    expect(view.result.current.selectedPlan?.productId).toBe('seller_pro_monthly');
    view.unmount();

    h.user = active({ subscriptionPlan: 'seller_pro_yearly', subscriptionExpiresAt: '2000-01-01T00:00:00Z' });
    view = await pick('seller_pro_monthly');
    expect(view.result.current.selectedPlan?.productId).toBe('seller_pro_monthly');
    view.unmount();

    h.user = active({ subscriptionPlan: 'seller_pro_yearly', subscriptionStatus: 'grace', subscriptionExpiresAt: '2000-01-01T00:00:00Z' });
    h.dispatch.mockClear();
    await pick('seller_pro_monthly');
    expect(alerts()[0].title).toBe('pricing:upgrade.yearlyActive');
  });

  it('reads the plan from the subscription object as well', async () => {
    h.user = { id: 'u1', role: 'agent', subscription: { status: 'trial', plan: 'Seller_Pro_Yearly' } };
    await pick('seller_pro_monthly');
    expect(alerts()[0].title).toBe('pricing:upgrade.yearlyActive');
  });

  it('sends a non-agent to their profile before Enterprise', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    await pick('seller_enterprise_yearly');
    expect(alerts()).toEqual([{ type: 'warning', title: 'pricing:enterprise.agentRequired', message: 'pricing:enterprise.agentRequiredMessage' }]);
    expect(h.navigate).toHaveBeenCalledWith(expect.stringMatching(/account\/profile$/));
  });

  it('sends an agent who already has an agency to the agency tab', async () => {
    h.user = { id: 'u1', role: 'agent', agencyId: 'ag1' };
    await pick('seller_enterprise_yearly');
    expect(alerts()[0].title).toBe('pricing:enterprise.alreadyHaveAgency');
    expect(h.navigate).toHaveBeenCalledWith(expect.stringMatching(/account\/agency$/));
  });

  it('opens the agency dialog for an agent (by role, available roles, agent id or licence)', async () => {
    for (const u of [
      { id: 'u1', role: 'agent' },
      { id: 'u1', role: 'private_seller', availableRoles: ['agent'] },
      { id: 'u1', role: 'private_seller', agentId: 'a1' },
      { id: 'u1', role: 'private_seller', licenseNumber: 'L-1' },
    ]) {
      h.user = u;
      h.dispatch.mockClear();
      const view = await pick('seller_enterprise_yearly');
      expect(h.dispatch.mock.calls.map(([a]) => a)).toEqual([{ type: 'TOGGLE_ENTERPRISE_MODAL', payload: true }]);
      expect(view.result.current.showPaymentWindow).toBe(false);
      view.unmount();
    }
  });
});

describe('usePricingPage: payment results', () => {
  it('on success closes the window, spends a game code, refreshes the user and confirms', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    h.discount = { code: 'WIN20', proYearly: 20 };
    dialogsDirect.setActiveDiscount(h.discount as never);
    const { result } = await setup();
    expect(result.current.gameDiscount).toEqual({ code: 'WIN20', percent: 20, validUntil: undefined });
    act(() => result.current.handlePlanSelection(result.current.proYearlyProduct!));
    await act(async () => { await result.current.handlePaymentSuccess('pi_1'); });
    expect(result.current.showPaymentWindow).toBe(false);
    expect(result.current.selectedPlan).toBeNull();
    expect(h.checkAuthStatus).toHaveBeenCalledTimes(1);
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'SET_ACTIVE_DISCOUNT', payload: null });
    expect(alerts().at(-1)).toEqual({ type: 'success', title: 'pricing:success.title', message: 'pricing:success.subscriptionActivatedWithReceipt' });
  });

  it('keeps a game code when the plan bought is not one it applies to', async () => {
    h.user = { id: 'u1', role: 'buyer' };
    h.discount = { code: 'WIN20', proYearly: 20 };
    dialogsDirect.setActiveDiscount(h.discount as never);
    const { result } = await setup();
    act(() => result.current.setActiveTab('buyer'));
    act(() => result.current.handlePlanSelection(result.current.buyerProduct!));
    await act(async () => { await result.current.handlePaymentSuccess('pi_1'); });
    expect(h.dispatch).not.toHaveBeenCalledWith({ type: 'SET_ACTIVE_DISCOUNT', payload: null });
  });

  it('still confirms when refreshing the user fails', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    h.checkAuthStatus = vi.fn(async () => { throw new Error('offline'); });
    const { result } = await setup();
    await act(async () => { await result.current.handlePaymentSuccess('pi_1'); });
    expect(alerts().at(-1)?.type).toBe('success');
  });

  it('ignores an expired game code', async () => {
    h.discount = { code: 'OLD', proYearly: 10, validUntil: '2000-01-01T00:00:00Z' };
    dialogsDirect.setActiveDiscount(h.discount as never);
    const { result } = await setup();
    expect(result.current.gameDiscount).toBeNull();
  });

  it('on error closes the window and shows the message, or the default text', async () => {
    const { result } = await setup();
    act(() => result.current.handlePaymentError('Card declined'));
    act(() => result.current.handlePaymentError(''));
    expect(result.current.showPaymentWindow).toBe(false);
    expect(alerts()).toEqual([
      { type: 'error', title: 'pricing:error.paymentFailed', message: 'Card declined' },
      { type: 'error', title: 'pricing:error.paymentFailed', message: 'pricing:error.paymentFailedMessage' },
    ]);
  });
});

describe('usePricingPage: promotions, special offers and agency featuring', () => {
  const listing = { id: 'L1', address: 'Flat', price: 100, imageUrl: '' };

  it('asks a visitor to sign in before promoting', async () => {
    const { result } = await setup();
    act(() => result.current.handlePromoteListing('premium'));
    act(() => result.current.handleSelectOffer('o1'));
    act(() => result.current.handleAgencyFeature('featured'));
    expect(h.dispatch.mock.calls.map(([a]) => a)).toEqual(Array(3).fill({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true, view: 'login' } }));
    expect(result.current.selectedPromoTier).toBeNull();
  });

  it('prices a listing promotion from the plan, falling back to the built-in prices', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    const { result } = await setup();
    expect(result.current.getPromotionPrice('featured', 7)).toBe(10);
    expect(result.current.getPromotionPrice('premium', 30)).toBe(111);
    expect(result.current.getPromotionPrice('premium', 90)).toBe(229);
    expect(result.current.getPromotionPrice('highlight', 30)).toBe(49);
    expect(result.current.getPromotionPrice('unknown', 30)).toBe(0);
    expect(result.current.getAgencyPrice('featured', 28)).toBe(25.5);
    expect(result.current.getAgencyPrice('featured', 14)).toBe(11.99);
    expect(result.current.getAgencyPrice('gold', 14)).toBe(0);
  });

  it('buys a listing promotion only once a tier and a listing are chosen', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    const { result } = await setup();
    act(() => result.current.handlePurchasePromotion());
    expect(result.current.showPaymentWindow).toBe(false);
    act(() => result.current.handlePromoteListing('featured'));
    act(() => result.current.handleSelectListingForPromotion(listing));
    act(() => result.current.setSelectedDuration(90));
    act(() => result.current.handlePurchasePromotion());
    expect(result.current.selectedPlan).toEqual({ name: 'Featured Promotion - 90 days', price: 70, interval: 'once', productId: 'listing_promo_featured_90days' });
    expect(result.current.showPaymentWindow).toBe(true);
  });

  it('buys a special offer at the chosen duration, else the 30-day or 7-day price', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    const { result } = await setup();
    act(() => result.current.handleSelectOffer('o1'));
    expect(result.current.selectedOfferId).toBe('o1');
    act(() => result.current.handleSelectListingForPromotion(listing));
    act(() => result.current.setSelectedDuration(7));
    act(() => result.current.handlePurchaseSpecialOffer());
    expect(result.current.selectedPlan).toEqual({ name: 'Summer deal - 7 days', price: 3, interval: 'once', productId: 'special_offer_o1_7days' });
    act(() => result.current.setSelectedDuration(90));
    act(() => result.current.handlePurchaseSpecialOffer());
    expect(result.current.selectedPlan?.price).toBe(9);
  });

  it('choosing an offer clears the chosen listing; an unknown offer buys nothing', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    const { result } = await setup();
    act(() => result.current.handleSelectListingForPromotion(listing));
    act(() => result.current.handleSelectOffer('nope'));
    expect(result.current.selectedListing).toBeNull();
    act(() => result.current.handleSelectListingForPromotion(listing));
    act(() => result.current.handlePurchaseSpecialOffer());
    expect(result.current.selectedPlan).toBeNull();
  });

  it('tells a user without an agency to get Enterprise first', async () => {
    h.user = { id: 'u1', role: 'agent' };
    const { result } = await setup();
    act(() => result.current.handleAgencyFeature('featured'));
    expect(alerts()).toEqual([{ type: 'warning', title: 'pricing:agency.needAgency', message: 'pricing:agency.needAgencyDescription' }]);
    expect(result.current.showPaymentWindow).toBe(false);
  });

  it('features an agency for the chosen duration', async () => {
    h.user = { id: 'u1', role: 'agent', agencyId: 'ag1' };
    const { result } = await setup();
    act(() => result.current.handleAgencyFeature('featured'));
    expect(result.current.selectedPlan).toEqual({ name: 'Featured Agency Plus - 4 Weeks', price: 25.5, interval: 'once', productId: 'featured_agency_28days' });
    for (const [days, label] of [[7, '1 Week'], [14, '2 Weeks'], [90, '90 Days']] as const) {
      act(() => result.current.setSelectedAgencyDuration(days));
      act(() => result.current.handleAgencyFeature('gold'));
      expect(result.current.selectedPlan?.name).toBe(`Featured Agency - ${label}`);
      expect(result.current.selectedPlan?.productId).toBe(`gold_agency_${days}days`);
    }
  });
});

describe('usePricingPage: plan state and small helpers', () => {
  it('marks the current plan active and lower or equal seller plans disabled', async () => {
    h.user = active({ subscriptionPlan: 'seller_pro_yearly' });
    const { result } = await setup();
    const r = result.current;
    expect(r.isActivePlan('seller_pro_yearly')).toBe(true);
    expect(r.isActivePlan('seller_pro_monthly')).toBe(false);
    expect(r.isActivePlan('seller_enterprise_yearly')).toBe(false);
    expect(r.isPlanDisabled('seller_pro_yearly')).toBe(true);
    expect(r.isPlanDisabled('seller_pro_monthly')).toBe(true);
    expect(r.isPlanDisabled('seller_enterprise_yearly')).toBe(false);
    expect(r.isPlanDisabled('buyer_pro_monthly')).toBe(false);
  });

  it('knows the monthly, enterprise (by tier) and buyer plans', async () => {
    h.user = active({ subscriptionPlan: 'seller_pro_monthly' });
    let view = await setup();
    expect(view.result.current.isActivePlan('seller_pro_monthly')).toBe(true);
    expect(view.result.current.isPlanDisabled('seller_pro_yearly')).toBe(false);
    view.unmount();

    h.user = active({ subscription: { tier: 'agency_owner' } });
    view = await setup();
    expect(view.result.current.isActivePlan('seller_enterprise_yearly')).toBe(true);
    expect(view.result.current.isPlanDisabled('seller_pro_yearly')).toBe(true);
    view.unmount();

    h.user = active({ role: 'buyer', subscriptionPlan: 'buyer_pro_monthly' });
    view = await setup();
    expect(view.result.current.isActivePlan('buyer_pro_monthly')).toBe(true);
    expect(view.result.current.isPlanDisabled('buyer_pro_monthly')).toBe(true);
    expect(view.result.current.isActivePlan('seller_pro_monthly')).toBe(false);
  });

  it('has no active plan for a visitor or a cancelled subscription', async () => {
    let view = await setup();
    expect(view.result.current.isActivePlan('seller_pro_yearly')).toBe(false);
    view.unmount();
    h.user = active({ subscriptionPlan: 'seller_pro_yearly', subscriptionStatus: 'expired' });
    view = await setup();
    expect(view.result.current.isActivePlan('seller_pro_yearly')).toBe(false);
    expect(view.result.current.isPlanDisabled('seller_pro_monthly')).toBe(false);
  });

  it('formats limits, badge colours, billing labels and the checkout role', async () => {
    expect([formatLimit(undefined), formatLimit(-1), formatLimit(5)]).toEqual(['0', 'Unlimited', '5']);
    expect(GAME_DISCOUNT_PLANS).toEqual(['seller_pro_monthly', 'seller_pro_yearly', 'seller_enterprise_yearly']);
    const { result, unmount } = await setup();
    const r = result.current;
    expect(['red', 'green', 'blue', 'amber', 'purple', undefined].map((c) => r.getBadgeColor(c)))
      .toEqual(['bg-red-500', 'bg-green-500', 'bg-primary', 'bg-amber-500', 'bg-primary', 'bg-primary']);
    expect(['yearly', 'monthly', 'weekly', 'one_time'].map((b) => r.getBillingLabel(b))).toEqual(['/year', '/month', '/week', '']);
    expect(r.getUserRole()).toBe('private_seller');
    unmount();
    h.user = { id: 'u1', role: 'agent' };
    const agent = await setup();
    expect(agent.result.current.getUserRole()).toBe('agent');
  });

  it('goes home (back) and to the legal pages', async () => {
    const { result } = await setup();
    act(() => result.current.handleBack());
    expect(h.navigate).toHaveBeenCalledWith(expect.any(String), { direction: 'back' });
    act(() => result.current.handleLegalNavigation('refund'));
    expect(h.navigate).toHaveBeenLastCalledWith(expect.stringMatching(/refund/));
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.dispatch);
});
