/**
 * Characterization tests for the account's subscription tab, written before the
 * P3-B8b split and kept unchanged after it (only the import path follows the move).
 *
 * They pin what the tab shows and the requests it sends: the products and current
 * subscription on mount, the no-subscription card, the plan card, the listing usage
 * and the "request more" dialog, refresh, cancel / restore / auto-renew, the upgrade
 * offer and its pro-rated price handed to the checkout, the agency owner's team
 * section, and the window events. The network is stubbed at `fetch`.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import SubscriptionManagement from '@/src/features/subscription/SubscriptionManagement.lazy';

type TestUser = {
  id: string;
  role?: string;
  primaryRole?: string;
  agencyId?: string;
  isEnterpriseTier?: boolean;
  subscription?: { listingsLimit?: number; listingsCreatedThisMonth?: number; activeListingsCount?: number; tier?: string };
};

const h = vi.hoisted(() => ({
  user: null as null | TestUser,
  dispatch: vi.fn(),
  paymentProps: [] as Array<Record<string, unknown>>,
}));

vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: h.user, isAuthenticated: !!h.user }, dispatch: h.dispatch }),
}));
vi.mock('@/src/features/room-styler', () => ({ RoomStylerUsageCard: () => null }));
vi.mock('@/src/features/payments/PaymentWindow.lazy', () => ({
  default: (props: Record<string, unknown>) => {
    h.paymentProps.push(props);
    return props.isOpen ? <div data-testid="payment-window">{String(props.planName)}</div> : null;
  },
}));

type Sent = { method: string; path: string; body: unknown; auth: string | null };
let sent: Sent[] = [];
let replies: Record<string, { status: number; body: unknown } | 'throw'> = {};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const NOW = new Date('2026-06-11T11:59:00Z');
const START = '2026-06-01T12:00:00Z';
const END = '2026-07-01T12:00:00Z';

type Sub = Record<string, unknown>;
const sub = (over: Sub = {}): Sub => ({
  _id: 'sub1', userId: 'u1', store: 'web', productId: 'pro_monthly',
  startDate: START, renewalDate: END, expirationDate: END,
  status: 'active', autoRenewing: true, price: 20, currency: 'EUR',
  isAcknowledged: true, createdAt: START, updatedAt: START, ...over,
});
const product = (productId: string, over: Record<string, unknown> = {}) => ({
  id: productId, productId, name: productId, price: 20, currency: 'EUR', billingPeriod: 'monthly',
  features: [`${productId} feature`], targetRole: 'seller', displayOrder: 1, highlighted: false, ...over,
});

const SELLER: TestUser = { id: 'u1', role: 'private_seller', primaryRole: 'private_seller', subscription: { listingsLimit: 10, listingsCreatedThisMonth: 2 } };

function reply(key: string, body: unknown, status = 200) { replies[key] = { status, body }; }
function setProducts(seller: unknown[], buyer: unknown[] = [], agent: unknown[] = []) {
  reply('GET /products?role=seller', { products: seller });
  reply('GET /products?role=buyer', { products: buyer });
  reply('GET /products?role=agent', { products: agent });
}

beforeEach(() => {
  sent = [];
  replies = {};
  h.user = SELLER;
  h.dispatch = vi.fn();
  h.paymentProps = [];
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(NOW);
  vi.spyOn(tokenService, 'getAccessToken').mockImplementation(() => (h.user ? 'test-token' : null));
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '') + url.search;
    if (path === '/health') return json({ ok: true });
    const method = (init?.method ?? 'GET').toUpperCase();
    const headers = new Headers(init?.headers);
    const raw = init?.body;
    sent.push({ method, path, body: typeof raw === 'string' ? JSON.parse(raw) : raw ?? null, auth: headers.get('Authorization') });
    const r = replies[`${method} ${path}`];
    if (r === 'throw') throw new TypeError('Failed to fetch');
    if (r) return json(r.body, r.status);
    if (path === '/auth/me') return json({ user: { id: 'u1', fresh: true } });
    return json({});
  }));
  setProducts([product('pro_monthly'), product('pro_yearly', { price: 200, billingPeriod: 'yearly', name: 'Pro Yearly' })]);
  reply('GET /subscriptions/current', { subscription: sub() });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const calls = (method: string, path: string) => sent.filter((s) => s.method === method && s.path === path);
async function show() {
  const view = render(<SubscriptionManagement userId="u1" />);
  await screen.findByText('management.title');
  return view;
}
async function showEmpty() {
  const view = render(<SubscriptionManagement userId="u1" />);
  await screen.findByText('management.viewPlans');
  return view;
}
const remainingOf = () => screen.getByText('management.remaining').previousElementSibling?.textContent;

describe('SubscriptionManagement: loading and requests', () => {
  it('shows the loading card first, then asks for the three product lists and the current subscription', async () => {
    render(<SubscriptionManagement userId="u1" />);
    expect(screen.getByText('management.loading')).toBeTruthy();
    await screen.findByText('management.title');
    for (const role of ['seller', 'buyer', 'agent']) expect(calls('GET', `/products?role=${role}`).length).toBeGreaterThan(0);
    const current = calls('GET', '/subscriptions/current');
    expect(current.length).toBeGreaterThan(0);
    expect(current[0].auth).toBe('Bearer test-token');
  });

  it('without a token it does not ask for the subscription and shows the no-subscription card', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    vi.mocked(tokenService.getAccessToken).mockReturnValue(null);
    await showEmpty();
    expect(calls('GET', '/subscriptions/current')).toHaveLength(0);
  });
});

describe('SubscriptionManagement: no subscription', () => {
  it('a seller sees the listing upgrade with the fallback benefits and a link to /subscribe', async () => {
    setProducts([]);
    reply('GET /subscriptions/current', { subscription: null });
    await showEmpty();
    expect(screen.getByText('management.upgradeListings')).toBeTruthy();
    for (const b of ['{listingsLimit} listings per month', '3 Promo Coupons/Month', 'Unlimited AI Chat', '20 Insights/Month']) expect(screen.getByText(b)).toBeTruthy();
    expect(screen.getByText('management.viewPlans').closest('a')?.getAttribute('href')).toBe('/subscribe');
  });

  it('a seller sees the first four features of the yearly seller product, with placeholders filled', async () => {
    setProducts([product('pro_yearly', { billingPeriod: 'yearly', listingsLimit: 250, features: ['{listingsLimit} listings', 'b', 'c', 'd', 'e'] })]);
    reply('GET /subscriptions/current', { subscription: null });
    await showEmpty();
    await screen.findByText('250 listings');
    expect(screen.getByText('d')).toBeTruthy();
    expect(screen.queryByText('e')).toBeNull();
  });

  it('a buyer sees the buyer offer built from the buyer_monthly product', async () => {
    h.user = { id: 'u1', role: 'buyer', primaryRole: 'buyer' };
    setProducts([], [product('buyer_monthly', { targetRole: 'buyer', features: ['Alerts first'] })]);
    reply('GET /subscriptions/current', { subscription: null });
    await showEmpty();
    expect(screen.getByText('management.getBuyerPro')).toBeTruthy();
    await screen.findByText('Alerts first');
  });

  it('an expired subscription shows the no-subscription card', async () => {
    reply('GET /subscriptions/current', { subscription: sub({ status: 'expired' }) });
    await showEmpty();
  });
});

describe('SubscriptionManagement: plan card', () => {
  it('shows the paid plan with its price, status and days remaining', async () => {
    await show();
    await screen.findByText('€20/month');
    expect(screen.getByText('management.status.active')).toBeTruthy();
    expect(screen.getByText('management.timeRemaining').nextElementSibling?.textContent).toBe('21');
    expect(screen.queryByText('management.couponApplied')).toBeNull();
  });

  it('a free (price 0) paid-plan subscription is shown as a coupon', async () => {
    reply('GET /subscriptions/current', { subscription: sub({ price: 0 }) });
    await show();
    expect(screen.getByText('management.couponApplied')).toBeTruthy();
    expect(screen.getByText('management.couponTitle')).toBeTruthy();
    expect(screen.getByText('management.freeDescription')).toBeTruthy();
  });

  it('merges the product lists by productId with the seller list first', async () => {
    setProducts([product('pro_monthly', { name: 'Seller Pro' })], [product('pro_monthly', { name: 'Buyer Dup' })]);
    await show();
    await screen.findByText('Seller Pro');
    expect(screen.queryByText('Buyer Dup')).toBeNull();
  });
});

describe('SubscriptionManagement: listing usage', () => {
  it('uses the user limit and this month’s count on a monthly plan', async () => {
    h.user = { ...SELLER, subscription: { listingsLimit: 10, listingsCreatedThisMonth: 3 } };
    await show();
    expect(screen.getByText('management.listingLimit')).toBeTruthy();
    expect(remainingOf()).toBe('7');
    expect(screen.queryByText('subscription:ui.subscriptionManagement.requestMoreListings')).toBeNull();
  });

  it('falls back to the product limit, then the plan limit, then the free plan', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    // The product's monthly allowance is never read: the product values handed to the card leave it out.
    setProducts([product('pro_monthly', { listingsPerMonth: 25, listingsLimit: 40 })]);
    const first = await show();
    await waitFor(() => expect(remainingOf()).toBe('40'));
    first.unmount();

    setProducts([product('pro_monthly')]);
    const second = await show();
    await waitFor(() => expect(remainingOf()).toBe('20'));
    second.unmount();

    reply('GET /subscriptions/current', { subscription: sub({ productId: 'mystery' }) });
    await show();
    await waitFor(() => expect(remainingOf()).toBe('3'));
  });

  // Main (99fd66c2d) made every plan's limit monthly: a yearly plan counts this month's listings too.
  it('a yearly plan counts the listings created this month and offers the request button near the limit', async () => {
    h.user = { ...SELLER, subscription: { listingsLimit: 10, listingsCreatedThisMonth: 9, activeListingsCount: 4 } };
    reply('GET /subscriptions/current', { subscription: sub({ productId: 'pro_yearly', price: 200 }) });
    await show();
    expect(screen.getByText('management.listingLimit')).toBeTruthy();
    expect(remainingOf()).toBe('1');
    expect(screen.getByText('subscription:ui.subscriptionManagement.requestMoreListings')).toBeTruthy();
  });

  it('at the limit it says so', async () => {
    h.user = { ...SELLER, subscription: { listingsLimit: 5, listingsCreatedThisMonth: 5 } };
    await show();
    expect(screen.getByText('subscription:ui.subscriptionManagement.limitReached')).toBeTruthy();
  });

  it('at 80% a request for more listings can be sent, then the dialog closes after 2 s', async () => {
    h.user = { ...SELLER, subscription: { listingsLimit: 10, listingsCreatedThisMonth: 8 } };
    await show();
    fireEvent.click(screen.getByText('subscription:ui.subscriptionManagement.requestMoreListings'));
    fireEvent.change(screen.getByPlaceholderText('subscription:ui.subscriptionManagement.tellUsWhyYouNeed'), { target: { value: 'Busy season' } });
    fireEvent.click(screen.getByText('subscription:ui.subscriptionManagement.sendRequest'));
    await screen.findByText('subscription:ui.subscriptionManagement.requestSentSuccessfully');
    expect(calls('POST', '/subscriptions/request-more-listings')[0].body).toEqual({ message: 'Busy season' });
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(screen.queryByText('subscription:ui.subscriptionManagement.requestMoreListings2')).toBeNull();
  });

  it('shows the server reason, or a default, when the request fails; cancel clears it', async () => {
    h.user = { ...SELLER, subscription: { listingsLimit: 10, listingsCreatedThisMonth: 9 } };
    reply('POST /subscriptions/request-more-listings', { message: 'Too many requests' }, 429);
    await show();
    fireEvent.click(screen.getByText('subscription:ui.subscriptionManagement.requestMoreListings'));
    fireEvent.click(screen.getByText('subscription:ui.subscriptionManagement.sendRequest'));
    await screen.findByText('Too many requests');
    expect(calls('POST', '/subscriptions/request-more-listings')[0].body).toEqual({ message: '' });

    reply('POST /subscriptions/request-more-listings', {}, 500);
    fireEvent.click(screen.getByText('subscription:ui.subscriptionManagement.sendRequest'));
    await screen.findByText('Failed to send request');
    fireEvent.click(screen.getByText('subscription:ui.subscriptionManagement.cancel'));
    expect(screen.queryByText('subscription:ui.subscriptionManagement.requestMoreListings2')).toBeNull();
  });
});

describe('SubscriptionManagement: refresh', () => {
  it('syncs the stats, reloads the user into the context and the subscription', async () => {
    await show();
    const before = calls('GET', '/subscriptions/current').length;
    fireEvent.click(screen.getByText('management.refresh'));
    await screen.findByText('management.title');
    await waitFor(() => expect(h.dispatch).toHaveBeenCalledWith({ type: 'UPDATE_USER', payload: { id: 'u1', fresh: true } }));
    expect(calls('POST', '/auth/sync-stats')).toHaveLength(1);
    expect(calls('GET', '/auth/me').length).toBeGreaterThan(0);
    expect(calls('GET', '/subscriptions/current').length).toBeGreaterThan(before);
  });
});

describe('SubscriptionManagement: cancel, restore, auto-renew', () => {
  it('cancels at the end of the period: POST cancel, user reload and the update event', async () => {
    const updated = vi.fn();
    window.addEventListener('subscriptionUpdated', updated);
    await show();
    fireEvent.click(screen.getByText('management.cancelPlan'));
    expect(screen.getByText('management.cancelSubscriptionQuestion')).toBeTruthy();
    fireEvent.click(screen.getByText('management.cancelModal.cancelAtEnd'));
    await waitFor(() => expect(updated).toHaveBeenCalled());
    expect(calls('POST', '/subscriptions/sub1/cancel')).toHaveLength(1);
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'UPDATE_USER', payload: { id: 'u1', fresh: true } });
    expect(screen.queryByText('management.cancelSubscriptionQuestion')).toBeNull();
    window.removeEventListener('subscriptionUpdated', updated);
  });

  it('offers a refund option for paid plans and keeps the dialog open with the reason on failure', async () => {
    reply('POST /subscriptions/sub1/cancel', { message: 'Cannot cancel now' }, 400);
    await show();
    fireEvent.click(screen.getByText('management.cancelPlan'));
    fireEvent.click(screen.getByText('management.cancelModal.cancelNowWithRefund'));
    expect((await screen.findAllByText('Cannot cancel now')).length).toBeGreaterThan(0);
    expect(screen.getByText('management.cancelSubscriptionQuestion')).toBeTruthy();
    fireEvent.click(screen.getByText('management.cancelModal.keepSub'));
    expect(screen.queryByText('management.cancelSubscriptionQuestion')).toBeNull();
    expect(screen.queryByText('Cannot cancel now')).toBeNull();
  });

  it('a coupon plan offers one button that stops auto-renewal', async () => {
    reply('GET /subscriptions/current', { subscription: sub({ price: 0 }) });
    await show();
    fireEvent.click(screen.getByText('management.cancelPlan'));
    expect(screen.getByText('management.cancelFreeTrial')).toBeTruthy();
    expect(screen.queryByText('management.cancelModal.cancelAtEnd')).toBeNull();
    fireEvent.click(screen.getByText('management.cancelModal.yesCancelAutoRenewal'));
    await waitFor(() => expect(calls('POST', '/subscriptions/sub1/cancel')).toHaveLength(1));
  });

  it('a pending cancellation can be restored after confirming', async () => {
    reply('GET /subscriptions/current', { subscription: sub({ status: 'pending_cancellation' }) });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    await show();
    expect(screen.getByText('management.cancelPending')).toBeTruthy();
    expect(screen.queryByText('management.settings')).toBeNull();
    fireEvent.click(screen.getByText('management.keepSubscription'));
    expect(confirm).toHaveBeenCalledWith('management.validation.confirmRestore');
    expect(calls('POST', '/subscriptions/sub1/restore')).toHaveLength(0);

    confirm.mockReturnValue(true);
    fireEvent.click(screen.getByText('management.keepSubscription'));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('management.validation.restoreSuccess'));
    expect(calls('POST', '/subscriptions/sub1/restore')).toHaveLength(1);
  });

  it('a cancelled but unexpired plan shows the cancelled notice with a resubscribe link', async () => {
    reply('GET /subscriptions/current', { subscription: sub({ status: 'canceled' }) });
    await show();
    expect(screen.getByText('management.cancelled')).toBeTruthy();
    expect(screen.getByText('management.resubscribe').closest('a')?.getAttribute('href')).toBe('/subscribe');
  });

  it('the auto-renew switch cancels when on and restores when off', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const alert = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    const first = await show();
    fireEvent.click(screen.getByRole('switch'));
    await waitFor(() => expect(alert).toHaveBeenCalledWith('management.validation.toggleAutoRenewalSuccess'));
    expect(calls('POST', '/subscriptions/sub1/cancel')).toHaveLength(1);
    first.unmount();

    reply('GET /subscriptions/current', { subscription: sub({ autoRenewing: false }) });
    await show();
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('false');
    fireEvent.click(screen.getByRole('switch'));
    await waitFor(() => expect(calls('POST', '/subscriptions/sub1/restore')).toHaveLength(1));
  });

  it('shows the toggle error from the server', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    reply('POST /subscriptions/sub1/cancel', { message: 'Store error' }, 502);
    await show();
    fireEvent.click(screen.getByRole('switch'));
    await screen.findByText('Store error');
  });
});

describe('SubscriptionManagement: upgrades', () => {
  it('offers the yearly plan with a pro-rated price and hands it to the checkout', async () => {
    await show();
    await screen.findByText('Pro Yearly');
    fireEvent.click(screen.getByText('buttons.upgradeNow'));
    const dialog = screen.getByText('management.upgradingTo').parentElement as HTMLElement;
    expect(within(dialog).getByText('€200')).toBeTruthy();
    // 10 of 30 days used on a €20 plan leaves €13.33 credit (capped at half the target price).
    expect(within(dialog).getByText('-€13.33')).toBeTruthy();
    expect(within(dialog).getByText('€186.67')).toBeTruthy();
    fireEvent.click(screen.getByText('management.payAmount'));
    expect(screen.getByTestId('payment-window').textContent).toBe('Pro Yearly');
    const props = h.paymentProps[h.paymentProps.length - 1];
    expect(props.productId).toBe('pro_yearly');
    expect(props.planInterval).toBe('year');
    expect(props.planPrice).toBeCloseTo(186.67, 2);
    expect(props.userRole).toBe('private_seller');
  });

  it('a coupon plan gets no credit', async () => {
    reply('GET /subscriptions/current', { subscription: sub({ price: 0 }) });
    await show();
    await screen.findByText('Pro Yearly');
    fireEvent.click(screen.getByText('buttons.upgradeNow'));
    fireEvent.click(screen.getByText('management.payAmount'));
    expect(h.paymentProps[h.paymentProps.length - 1].planPrice).toBe(200);
  });

  it('hides buyer, agency and legacy alias plans from a seller', async () => {
    setProducts([
      product('pro_monthly'),
      product('pro_yearly', { price: 200, billingPeriod: 'yearly', name: 'Pro Yearly' }),
      product('seller_pro_yearly', { price: 200, billingPeriod: 'yearly', name: 'Legacy Yearly' }),
      product('agency_yearly', { price: 900, billingPeriod: 'yearly', name: 'Enterprise' }),
    ], [product('buyer_pro_yearly', { name: 'Buyer Yearly', billingPeriod: 'yearly' })]);
    await show();
    await screen.findByText('Pro Yearly');
    expect(screen.queryByText('Legacy Yearly')).toBeNull();
    expect(screen.queryByText('Enterprise')).toBeNull();
    expect(screen.queryByText('Buyer Yearly')).toBeNull();
  });

  it('a buyer sees the enterprise plan unless they already have an agency', async () => {
    h.user = { id: 'u1', role: 'buyer', primaryRole: 'buyer' };
    setProducts([product('agency_yearly', { price: 900, billingPeriod: 'yearly', name: 'Enterprise' })], [product('buyer_monthly', { name: 'Buyer Pro' })]);
    reply('GET /subscriptions/current', { subscription: sub({ productId: 'buyer_monthly' }) });
    const first = await show();
    await screen.findByText('Enterprise');
    first.unmount();

    h.user = { id: 'u1', role: 'buyer', primaryRole: 'buyer', agencyId: 'ag1' };
    await show();
    await screen.findByText('Buyer Pro');
    expect(screen.queryByText('Enterprise')).toBeNull();
  });
});

describe('SubscriptionManagement: agency team', () => {
  const OWNER: TestUser = { id: 'u1', role: 'agent', primaryRole: 'agent', agencyId: 'ag1', isEnterpriseTier: true, subscription: { listingsLimit: 750 } };
  beforeEach(() => {
    h.user = OWNER;
    reply('GET /subscriptions/current', { subscription: sub({ productId: 'agency_agent_yearly', price: 0 }) });
    reply('GET /agencies/ag1', { agency: { _id: 'ag1', invitationCode: 'INV-1', totalAgents: 2 } });
    reply('GET /agencies/ag1/coupons', {
      agentCoupons: {
        coupons: [
          { code: 'AG-1', status: 'available', generatedAt: START, expiresAt: END },
          { code: 'AG-2', status: 'used', generatedAt: START, expiresAt: END, usedBy: { name: 'Ana', email: 'ana@example.test' }, usedAt: START },
        ],
        available: 1, used: 1, canGenerateMore: true,
      },
      promotionCoupons: { monthly: 3, available: 2, used: 1, lastRefresh: START },
    });
  });

  it('shows the invitation code, the agent coupons and the promotion coupons', async () => {
    await show();
    await screen.findByText('INV-1');
    expect(screen.getByText('AG-1')).toBeTruthy();
    expect(screen.getByText('AG-2')).toBeTruthy();
    expect(screen.getByText('Ana')).toBeTruthy();
    expect(screen.getByText('management.promotionCoupons')).toBeTruthy();
    expect(calls('GET', '/agencies/ag1')[0].auth).toBe('Bearer test-token');
    expect(calls('GET', '/agencies/ag1/coupons').length).toBeGreaterThan(0);
  });

  it('copies a code and shows the tick for 2 s', async () => {
    const writeText = vi.fn(async () => undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await show();
    await screen.findByText('INV-1');
    fireEvent.click(screen.getByTitle('management.copyCode'));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('INV-1'));
  });

  it('generates coupons and reloads the team data', async () => {
    await show();
    await screen.findByText('INV-1');
    const before = calls('GET', '/agencies/ag1').length;
    fireEvent.click(screen.getByText('management.generateCoupons'));
    await waitFor(() => expect(calls('POST', '/agencies/ag1/coupons/generate')).toHaveLength(1));
    await waitFor(() => expect(calls('GET', '/agencies/ag1').length).toBeGreaterThan(before));
  });

  it('shows the reason when generating fails', async () => {
    reply('POST /agencies/ag1/coupons/generate', { message: 'Limit reached' }, 400);
    await show();
    await screen.findByText('INV-1');
    fireEvent.click(screen.getByText('management.generateCoupons'));
    expect((await screen.findAllByText('Limit reached')).length).toBeGreaterThan(0);
  });

  it('emails the promotion coupons and shows "sent" for 3 s', async () => {
    await show();
    await screen.findByText('INV-1');
    fireEvent.click(screen.getByText('management.sendViaEmail'));
    await screen.findByText('management.sent');
    expect(calls('POST', '/agencies/ag1/coupons/send-promotion-email')).toHaveLength(1);
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(screen.queryByText('management.sent')).toBeNull();
  });

  it('is hidden from a member who is not an agency owner', async () => {
    h.user = { ...OWNER, isEnterpriseTier: false };
    await show();
    await waitFor(() => expect(calls('GET', '/agencies/ag1/coupons').length).toBeGreaterThan(0));
    expect(screen.queryByText('INV-1')).toBeNull();
  });
});

describe('SubscriptionManagement: events and polling', () => {
  it('reloads the subscription every 30 s', async () => {
    await show();
    const before = calls('GET', '/subscriptions/current').length;
    await act(async () => { await vi.advanceTimersByTimeAsync(30_000); });
    expect(calls('GET', '/subscriptions/current').length).toBe(before + 1);
  });

  it('reloads on payment and subscription events, and clears on a revoked subscription', async () => {
    await show();
    const before = calls('GET', '/subscriptions/current').length;
    act(() => { window.dispatchEvent(new Event('paymentSuccess')); });
    await waitFor(() => expect(calls('GET', '/subscriptions/current').length).toBeGreaterThan(before));

    reply('GET /subscriptions/current', { subscription: null });
    act(() => { window.dispatchEvent(new Event('subscriptionRevoked')); });
    await screen.findByText('management.viewPlans');
  });

  it('reloads the user when the tab becomes visible again', async () => {
    await show();
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });
    await waitFor(() => expect(h.dispatch).toHaveBeenCalledWith({ type: 'UPDATE_USER', payload: { id: 'u1', fresh: true } }));
  });
});
