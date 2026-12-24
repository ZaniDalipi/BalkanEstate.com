/**
 * Characterization tests for the subscription expiry check and its two dialogs,
 * written before the P3-B8b split and kept unchanged after it (only the import
 * paths follow the move).
 *
 * They pin the expiry-check request and its 10-minute poll, the "expired" dialog's
 * three showings (first time, day 3+, day 7+) counted in localStorage per user, the
 * "expiring soon" warning remembered per expiry date, and the reactivation: a direct
 * POST first, the checkout window as the fallback.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { useSubscriptionExpiry } from '@/src/features/subscription';
import SubscriptionExpiryModals from '@/src/features/subscription/SubscriptionExpiryModals.lazy';

const h = vi.hoisted(() => ({
  user: { id: 'u1', role: 'private_seller', email: 'u1@example.test' } as null | Record<string, unknown>,
  paymentProps: [] as Array<Record<string, unknown>>,
  store: {} as Record<string, string>,
}));

vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: h.user, isAuthenticated: !!h.user }, dispatch: vi.fn() }),
}));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: vi.fn(), goBack: vi.fn() }));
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
const calls = (method: string, path: string) => sent.filter((s) => s.method === method && s.path === path);
const reply = (key: string, body: unknown, status = 200) => { replies[key] = { status, body }; };

const DAY = 86_400_000;
const NOW = new Date('2026-06-11T12:00:00Z').getTime();
const COUNT_KEY = 'be_sub_exp_v3_u1';
const WARNING_KEY = 'sub_expiry_warning_dismissed_for';

beforeEach(() => {
  sent = [];
  replies = {};
  h.user = { id: 'u1', role: 'private_seller', email: 'u1@example.test' };
  h.paymentProps = [];
  h.store = {};
  vi.mocked(navigate).mockClear();
  vi.mocked(localStorage.getItem).mockImplementation((k: string) => h.store[k] ?? null);
  vi.mocked(localStorage.setItem).mockImplementation((k: string, v: string) => { h.store[k] = String(v); });
  vi.mocked(localStorage.removeItem).mockImplementation((k: string) => { delete h.store[k]; });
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
    return json({});
  }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const expired = (daysAgo: number) => ({
  hasSubscription: true, isExpired: true, isExpiringSoon: false, hoursUntilExpiry: 0,
  expirationDate: new Date(NOW - daysAgo * DAY).toISOString(), productId: 'pro_monthly', status: 'expired',
});
const expiringSoon = () => ({
  hasSubscription: true, isExpired: false, isExpiringSoon: true, hoursUntilExpiry: 5.2,
  expirationDate: new Date(NOW + 5 * 3_600_000).toISOString(), productId: 'pro_yearly', status: 'active',
});

describe('useSubscriptionExpiry', () => {
  it('does nothing while signed out', async () => {
    renderHook(() => useSubscriptionExpiry(false, 'u1'));
    await act(async () => { await vi.advanceTimersByTimeAsync(10); });
    expect(sent).toHaveLength(0);
  });

  it('asks for the expiry check with the token, then every 10 minutes', async () => {
    reply('GET /subscriptions/expiry-check', expiringSoon());
    const { result } = renderHook(() => useSubscriptionExpiry(true, 'u1'));
    await waitFor(() => expect(result.current.expiryInfo?.isExpiringSoon).toBe(true));
    expect(result.current.loading).toBe(false);
    expect(result.current.expiredPhase).toBeNull();
    expect(calls('GET', '/subscriptions/expiry-check')).toHaveLength(1);
    expect(sent[0].auth).toBe('Bearer test-token');
    await act(async () => { await vi.advanceTimersByTimeAsync(10 * 60 * 1000); });
    expect(calls('GET', '/subscriptions/expiry-check')).toHaveLength(2);
  });

  it.each([
    [undefined, 0, 1],
    [1, 2, null],
    [1, 3, 2],
    [2, 6, null],
    [2, 7, 3],
    [3, 30, null],
  ] as const)('shown %s time(s), %s days after expiry → phase %s', async (count, days, phase) => {
    if (count !== undefined) h.store[COUNT_KEY] = JSON.stringify({ c: count });
    reply('GET /subscriptions/expiry-check', expired(days));
    const { result } = renderHook(() => useSubscriptionExpiry(true, 'u1'));
    await waitFor(() => expect(result.current.expiryInfo).not.toBeNull());
    expect(result.current.expiredPhase).toBe(phase);
  });

  it('counts a dismissal, a final dismissal and clears on payment', async () => {
    reply('GET /subscriptions/expiry-check', expired(0));
    const { result } = renderHook(() => useSubscriptionExpiry(true, 'u1'));
    await waitFor(() => expect(result.current.expiredPhase).toBe(1));
    act(() => result.current.dismissExpiredModal());
    expect(result.current.expiredPhase).toBeNull();
    expect(JSON.parse(h.store[COUNT_KEY])).toEqual({ c: 1 });
    act(() => result.current.dismissExpiredModalFinal());
    expect(JSON.parse(h.store[COUNT_KEY])).toEqual({ c: 3 });
    act(() => result.current.clearExpiredModal());
    expect(h.store[COUNT_KEY]).toBeUndefined();
  });

  it('works the phase out once per session, not on later polls', async () => {
    reply('GET /subscriptions/expiry-check', expired(0));
    const { result } = renderHook(() => useSubscriptionExpiry(true, 'u1'));
    await waitFor(() => expect(result.current.expiredPhase).toBe(1));
    act(() => result.current.dismissExpiredModal());
    h.store[COUNT_KEY] = JSON.stringify({ c: 0 });
    await act(async () => { await vi.advanceTimersByTimeAsync(10 * 60 * 1000); });
    expect(calls('GET', '/subscriptions/expiry-check')).toHaveLength(2);
    expect(result.current.expiredPhase).toBeNull();
  });
});

type Props = React.ComponentProps<typeof SubscriptionExpiryModals>;
function show(overrides: Partial<Props> = {}) {
  const props: Props = {
    expiryInfo: expired(0),
    expiredPhase: 1,
    onDismissWarning: vi.fn(),
    onDismissExpired: vi.fn(),
    onDismissExpiredFinal: vi.fn(),
    onPaymentSuccess: vi.fn(),
    ...overrides,
  };
  const view = render(<SubscriptionExpiryModals {...props} />);
  return { props, ...view };
}

describe('SubscriptionExpiryModals', () => {
  it('shows nothing without a subscription', () => {
    const { container } = show({ expiryInfo: { ...expired(0), hasSubscription: false } });
    expect(container.innerHTML).toBe('');
  });

  it('the expired dialog offers "maybe later", and "no thanks" in its last showing', () => {
    const first = show();
    expect(screen.getByText('subscription:ui.subscriptionExpiryModals.yourSubscriptionHasExpired')).toBeTruthy();
    expect(screen.getByText('pro monthly')).toBeTruthy();
    fireEvent.click(screen.getByText('subscription:ui.subscriptionExpiryModals.maybeLater'));
    expect(first.props.onDismissExpired).toHaveBeenCalled();
    first.unmount();

    const last = show({ expiredPhase: 3 });
    fireEvent.click(screen.getByText('subscription:ui.subscriptionExpiryModals.noThanks'));
    expect(last.props.onDismissExpiredFinal).toHaveBeenCalled();
    expect(last.props.onDismissExpired).not.toHaveBeenCalled();
  });

  it('hides the expired dialog when there is no phase', () => {
    show({ expiredPhase: null });
    expect(screen.queryByText('subscription:ui.subscriptionExpiryModals.yourSubscriptionHasExpired')).toBeNull();
  });

  it('the expiring-soon warning shows the hours left and is remembered per expiry date', () => {
    const info = expiringSoon();
    const first = show({ expiryInfo: info, expiredPhase: null });
    expect(screen.getByText('subscription:ui.subscriptionExpiryModals.subscriptionExpiringSoon')).toBeTruthy();
    expect(screen.getByText(/6 hours remaining/)).toBeTruthy();
    fireEvent.click(screen.getByText('subscription:ui.subscriptionExpiryModals.remindMeLater'));
    expect(h.store[WARNING_KEY]).toBe(info.expirationDate);
    expect(first.props.onDismissWarning).toHaveBeenCalled();
    first.unmount();

    show({ expiryInfo: info, expiredPhase: null });
    expect(screen.queryByText('subscription:ui.subscriptionExpiryModals.subscriptionExpiringSoon')).toBeNull();
  });

  it('reactivates directly: POST with the product, then the success callback and event', async () => {
    const updated = vi.fn();
    window.addEventListener('subscriptionUpdated', updated);
    const { props } = show();
    fireEvent.click(screen.getByText('subscription:ui.subscriptionExpiryModals.reactivatePlan'));
    await waitFor(() => expect(props.onPaymentSuccess).toHaveBeenCalled());
    expect(props.onDismissExpired).toHaveBeenCalled();
    const post = calls('POST', '/payments/reactivate-subscription')[0];
    expect(post.body).toEqual({ productId: 'pro_monthly' });
    expect(post.auth).toBe('Bearer test-token');
    expect(updated).toHaveBeenCalled();
    window.removeEventListener('subscriptionUpdated', updated);
  });

  it('"renew now" in the warning also counts as dismissing the expired dialog', async () => {
    const { props } = show({ expiryInfo: expiringSoon(), expiredPhase: null });
    fireEvent.click(screen.getByText('subscription:ui.subscriptionExpiryModals.renewNow'));
    await waitFor(() => expect(props.onPaymentSuccess).toHaveBeenCalled());
    expect(props.onDismissExpired).toHaveBeenCalled();
    expect(calls('POST', '/payments/reactivate-subscription')[0].body).toEqual({ productId: 'pro_yearly' });
  });

  it('when reactivation fails it finds the product and opens the checkout', async () => {
    reply('POST /payments/reactivate-subscription', { message: 'Card needed' }, 402);
    reply('GET /products?role=seller', { products: [{ productId: 'other', name: 'Other', price: 1, billingPeriod: 'monthly' }] });
    reply('GET /products?role=buyer', { products: [{ productId: 'pro_monthly', name: 'Pro Monthly', price: 20, billingPeriod: 'monthly' }] });
    show();
    fireEvent.click(screen.getByText('subscription:ui.subscriptionExpiryModals.reactivatePlan'));
    await screen.findByTestId('payment-window');
    expect(calls('GET', '/products?role=agent')).toHaveLength(0);
    const props = h.paymentProps[h.paymentProps.length - 1];
    expect(props).toMatchObject({ planName: 'Pro Monthly', planPrice: 20, planInterval: 'month', productId: 'pro_monthly', userRole: 'private_seller' });
  });

  it('with no matching product the checkout gets a name from the product id and price 0', async () => {
    reply('POST /payments/reactivate-subscription', {}, 500);
    h.user = { id: 'u1', role: 'agent' };
    show({ expiryInfo: { ...expired(0), productId: 'agency_yearly' } });
    fireEvent.click(screen.getByText('subscription:ui.subscriptionExpiryModals.reactivatePlan'));
    await screen.findByTestId('payment-window');
    expect(calls('GET', '/products?role=agent')).toHaveLength(1);
    expect(h.paymentProps[h.paymentProps.length - 1]).toMatchObject({ planName: 'agency yearly', planPrice: 0, planInterval: 'year', userRole: 'agent' });
  });

  it('without a token it goes to the account page', async () => {
    const { props } = show();
    vi.mocked(tokenService.getAccessToken).mockReturnValue(null);
    fireEvent.click(screen.getByText('subscription:ui.subscriptionExpiryModals.reactivatePlan'));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith(paths.account()));
    expect(props.onDismissExpired).toHaveBeenCalled();
    expect(sent).toHaveLength(0);
  });
});
