/**
 * Characterization tests for the pages the payment provider returns to, written
 * before the P3-B8b split and kept unchanged after it (only import paths follow).
 *
 * PaymentSuccess: which verification request the URL leads to, the details shown,
 * the "activating" fallback when verification fails, the user refresh after a
 * paid result, the delayed cache refreshes, and the agency created after an
 * Enterprise payment (its codes, alerts and navigation).
 * PaymentCancel: its three ways out.
 *
 * Pinned as is: the page reads `window.location.search` once on mount; the
 * "pending_payment" entry is removed from sessionStorage whatever its content.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { trackEvent } from '@/src/shared/components/marketing/Analytics';
import PaymentSuccess from '@/src/features/payments/PaymentSuccess.page';
import PaymentCancel from '@/src/features/payments/PaymentCancel.page';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { dialogsDirect, recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

const h = vi.hoisted(() => ({
  signedIn: true,
  pendingAgencyData: null as null | Record<string, unknown>,
  dispatch: vi.fn(),
  fetchProperties: vi.fn(),
}));

vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({
    state: { currentUser: h.signedIn ? { id: 'u1' } : null, isAuthenticated: h.signedIn, pendingAgencyData: h.pendingAgencyData },
    dispatch: h.dispatch,
  }),
}));
// The loaded listings moved from AppContext into the properties feature (after B8):
// loadListings is mocked with the same stub.
vi.mock('@/src/features/properties', async (orig) => ({ ...(await orig<object>()), loadListings: () => h.fetchProperties() }));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: vi.fn(), goBack: vi.fn() }));
vi.mock('@/src/infrastructure/api/payloadEncryption', async (orig) => ({
  ...(await orig<object>()),
  encryptSensitiveFields: async (body: Record<string, unknown>) => body,
  generateResponseKey: async () => null,
}));
vi.mock('@/src/shared/components/marketing/Analytics', () => ({ trackEvent: vi.fn(), trackEcommerce: { subscribe: vi.fn() } }));

type Sent = { method: string; path: string; body: unknown };
let sent: Sent[] = [];
let replies: Record<string, { status: number; body: unknown }> = {};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

let client: QueryClient;
beforeEach(() => {
  sent = [];
  replies = { 'GET /auth/me': { status: 200, body: { user: { id: 'u1', subscriptionStatus: 'active' } } } };
  h.signedIn = true;
  h.pendingAgencyData = null;
  h.dispatch.mockClear();
  h.fetchProperties.mockClear();
  vi.mocked(navigate).mockClear();
  vi.mocked(trackEvent).mockClear();
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  vi.spyOn(tokenService, 'getAccessToken').mockImplementation(() => (h.signedIn ? 'test-token' : null));
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    if (path === '/health') return json({ ok: true });
    const method = (init?.method ?? 'GET').toUpperCase();
    const raw = init?.body;
    sent.push({ method, path, body: typeof raw === 'string' ? JSON.parse(raw) : raw ?? null });
    const reply = replies[`${method} ${path}`];
    return reply ? json(reply.body, reply.status) : json({ message: 'not stubbed' }, 404);
  }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.history.replaceState(null, '', '/');
  vi.mocked(sessionStorage.getItem).mockReset();
  vi.mocked(sessionStorage.removeItem).mockClear();
});

function showSuccess(search: string) {
  window.history.replaceState(null, '', `/payment/success${search}`);
  return render(<QueryClientProvider client={client}><PaymentSuccess /></QueryClientProvider>);
}
const gets = () => sent.filter((s) => s.method === 'GET').map((s) => s.path);

describe('PaymentSuccess', () => {
  it('says no session was found without a session, order or provider', async () => {
    showSuccess('');
    expect(await screen.findByText('success.verificationFailed')).toBeTruthy();
    expect(screen.getByText('success.noSessionFound')).toBeTruthy();
    expect(sent).toHaveLength(0);
    fireEvent.click(screen.getByRole('button', { name: 'success.returnToAccount' }));
    expect(navigate).toHaveBeenCalledWith(paths.account());
  });

  it('asks to sign in when there is no token', async () => {
    h.signedIn = false;
    showSuccess('?session_id=sess_1');
    expect(await screen.findByText('success.loginToVerify')).toBeTruthy();
    expect(sent).toHaveLength(0);
  });

  it('verifies a session, shows the details and refreshes the user', async () => {
    replies['GET /payments/verify-session/sess_1'] = {
      status: 200,
      body: {
        success: true, paymentStatus: 'paid', amountTotal: 29.9, customerEmail: 'pay@example.test', orderId: 'ord_1',
        subscription: { plan: 'Seller Pro', expiresAt: '2027-01-31T00:00:00.000Z', status: 'active' },
      },
    };
    // sessionStorage is a stub in the test setup.
    vi.mocked(sessionStorage.getItem).mockImplementation((key: string) => (key === 'pending_payment' ? 'opaque' : null));
    showSuccess('?session_id=sess_1&provider=web');
    expect(await screen.findByText('success.title')).toBeTruthy();
    expect(screen.getByText('paid')).toBeTruthy();
    expect(screen.getByText('€29.90')).toBeTruthy();
    expect(screen.getByText('pay@example.test')).toBeTruthy();
    expect(screen.getByText('Seller Pro')).toBeTruthy();
    expect(screen.getByText('payment:ui.paymentSuccess.onlinePayment')).toBeTruthy();
    expect(screen.getByText('sess_1')).toBeTruthy();
    expect(sessionStorage.removeItem).toHaveBeenCalledWith('pending_payment');
    await waitFor(() => expect(h.dispatch).toHaveBeenCalledWith({ type: 'SET_CURRENT_USER', payload: { id: 'u1', subscriptionStatus: 'active' } }));
    expect(gets()).toEqual(['/payments/verify-session/sess_1', '/auth/me']);
    expect(trackEvent).toHaveBeenCalledWith('purchase', expect.objectContaining({ transaction_id: 'ord_1', value: 29.9, payment_provider: 'web' }));
  });

  it('verifies an order id when there is no session id', async () => {
    replies['GET /payments/verify-order/ord_7'] = { status: 200, body: { success: true, paymentStatus: 'processing' } };
    showSuccess('?order_id=ord_7');
    expect(await screen.findByText('success.title')).toBeTruthy();
    expect(screen.getByText('processing')).toBeTruthy();
    expect(screen.getByText('payment:ui.paymentSuccess.orderId:')).toBeTruthy();
    expect(screen.getByText('ord_7')).toBeTruthy();
    // Not paid: no user refresh.
    expect(gets()).toEqual(['/payments/verify-order/ord_7']);
  });

  it('shows the plan as activating when the verification request fails', async () => {
    replies['GET /payments/verify-session/sess_2'] = { status: 500, body: { message: 'boom' } };
    showSuccess('?session_id=sess_2');
    expect(await screen.findByText('success.title')).toBeTruthy();
    expect(screen.getByText('paid')).toBeTruthy();
    expect(screen.getByText('Pro Monthly')).toBeTruthy();
    expect(screen.getByText('payment:ui.paymentSuccess.paymentProvider')).toBeTruthy();
  });

  it('a provider alone is not enough to verify', async () => {
    showSuccess('?provider=paysera');
    expect(await screen.findByText('success.verificationFailed')).toBeTruthy();
    expect(screen.getByText('Invalid payment verification parameters')).toBeTruthy();
  });

  it('refreshes listings and promotions 3 s and 10 s after a paid result', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    replies['GET /payments/verify-session/sess_3'] = { status: 200, body: { success: true, paymentStatus: 'paid' } };
    const invalidate = vi.spyOn(client, 'invalidateQueries');
    showSuccess('?session_id=sess_3');
    await screen.findByText('success.title');
    await waitFor(() => expect(h.dispatch).toHaveBeenCalled());
    expect(h.fetchProperties).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(h.fetchProperties).toHaveBeenCalledTimes(1);
    expect(invalidate.mock.calls.map(([f]) => f?.queryKey)).toEqual([['properties'], ['promotions']]);
    await act(async () => { await vi.advanceTimersByTimeAsync(7000); });
    expect(h.fetchProperties).toHaveBeenCalledTimes(2);
    expect(invalidate).toHaveBeenCalledTimes(5);
  });

  it('creates the pending agency after an Enterprise payment', async () => {
    h.pendingAgencyData = { name: 'Drita Homes', city: 'Tirana' };
    dialogsDirect.setPendingAgencyData(h.pendingAgencyData);
    replies['GET /payments/verify-session/sess_4'] = {
      status: 200, body: { success: true, paymentStatus: 'paid', subscription: { plan: 'Enterprise Yearly', expiresAt: '', status: 'active' } },
    };
    replies['POST /agencies'] = {
      status: 201,
      body: {
        agency: {
          id: 'ag1', slug: 'drita-homes', name: 'Drita Homes',
          agentCoupons: [
            { code: 'TEAM-AAA', expiresAt: '2027-02-01', status: 'available' },
            { code: 'TEAM-BBB', expiresAt: '2027-02-01', status: 'used' },
          ],
        },
      },
    };
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } });
    showSuccess('?session_id=sess_4');
    expect(await screen.findByText('payment:ui.paymentSuccess.agencyCreatedSuccessfully')).toBeTruthy();
    expect(sent.find((s) => s.method === 'POST')).toEqual({ method: 'POST', path: '/agencies', body: { name: 'Drita Homes', city: 'Tirana' } });
    expect(screen.getByText('TEAM-AAA')).toBeTruthy();
    expect(screen.queryByText('TEAM-BBB')).toBeNull();
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'SET_PENDING_AGENCY_DATA', payload: null });
    expect(h.dispatch).toHaveBeenCalledWith({
      type: 'SHOW_ALERT',
      payload: { type: 'success', title: 'payment:ui.paymentSuccess.agencyCreated', message: 'Your agency "Drita Homes" has been created successfully.' },
    });
    fireEvent.click(screen.getByTitle('payment:ui.paymentSuccess.copyCode'));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith('TEAM-AAA'));
    expect(await screen.findByTitle('payment:ui.paymentSuccess.copied')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /payment:ui\.paymentSuccess\.viewYourAgency/ }));
    expect(navigate).toHaveBeenCalledWith(paths.agency('drita-homes'));
  });

  it('warns that the agency setup is pending when creating it fails', async () => {
    h.pendingAgencyData = { name: 'Drita Homes' };
    dialogsDirect.setPendingAgencyData(h.pendingAgencyData);
    replies['GET /payments/verify-session/sess_5'] = {
      status: 200, body: { success: true, paymentStatus: 'paid', subscription: { plan: 'Agency Pro', expiresAt: '', status: 'active' } },
    };
    replies['POST /agencies'] = { status: 400, body: { message: 'Name taken' } };
    showSuccess('?session_id=sess_5');
    await screen.findByText('success.title');
    await waitFor(() => expect(h.dispatch).toHaveBeenCalledWith({
      type: 'SHOW_ALERT',
      payload: {
        type: 'warning',
        title: 'payment:ui.paymentSuccess.agencySetupPending',
        message: 'payment:ui.paymentSuccess.paymentSuccessfulPleaseCompleteYour',
      },
    }));
    expect(screen.queryByText('payment:ui.paymentSuccess.agencyCreatedSuccessfully')).toBeNull();
  });

  it('does not create an agency for other plans', async () => {
    h.pendingAgencyData = { name: 'Drita Homes' };
    dialogsDirect.setPendingAgencyData(h.pendingAgencyData);
    replies['GET /payments/verify-session/sess_6'] = {
      status: 200, body: { success: true, paymentStatus: 'paid', subscription: { plan: 'Seller Pro', expiresAt: '', status: 'active' } },
    };
    showSuccess('?session_id=sess_6');
    await screen.findByText('success.title');
    await waitFor(() => expect(gets()).toContain('/auth/me'));
    expect(sent.some((s) => s.method === 'POST')).toBe(false);
  });

  it('leads to the account and the home page', async () => {
    replies['GET /payments/verify-session/sess_8'] = { status: 200, body: { success: true, paymentStatus: 'open' } };
    showSuccess('?session_id=sess_8');
    fireEvent.click(await screen.findByRole('button', { name: 'success.goToAccount' }));
    expect(navigate).toHaveBeenLastCalledWith(paths.account());
    fireEvent.click(screen.getByRole('button', { name: 'success.browseProperties' }));
    expect(navigate).toHaveBeenLastCalledWith(paths.home());
  });
});

describe('PaymentCancel', () => {
  it('offers pricing, home and support', () => {
    render(<PaymentCancel />);
    expect(screen.getByText('cancel.title')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'cancel.tryAgain' }));
    expect(navigate).toHaveBeenLastCalledWith(paths.pricing());
    fireEvent.click(screen.getByRole('button', { name: 'cancel.returnHome' }));
    expect(navigate).toHaveBeenLastCalledWith(paths.home());
    fireEvent.click(screen.getByRole('button', { name: 'cancel.contactSupport' }));
    expect(navigate).toHaveBeenLastCalledWith(paths.inbox());
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.dispatch);
});
