/**
 * Characterization tests for the checkout window, written before the P3-B8b split
 * and kept unchanged after it (only the import path follows the move).
 *
 * They pin what the window shows and the requests it sends: the sign-in check,
 * the subscription conflict view, the "coming soon" card with its coupon and free
 * activation, and the paid checkout behind the launch switch (popup, polling,
 * redirect fallback, errors). The network is stubbed at `fetch`; payload
 * encryption is a pass-through so the bodies can be read.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import PaymentWindow from '@/src/features/payments/PaymentWindow.lazy';

type TestUser = { id: string; subscriptionPlan?: string; subscriptionStatus?: string; country?: string };

const h = vi.hoisted(() => ({
  user: null as null | TestUser,
  comingSoon: true,
  devMode: true,
}));

vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: h.user, isAuthenticated: !!h.user }, dispatch: vi.fn() }),
}));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: vi.fn(), goBack: vi.fn() }));
vi.mock('@/src/infrastructure/api/payloadEncryption', async (orig) => ({
  ...(await orig<object>()),
  encryptSensitiveFields: async (body: Record<string, unknown>) => body,
  generateResponseKey: async () => null,
}));
vi.mock('@/src/shared/components/marketing/Analytics', () => ({
  trackEvent: vi.fn(),
  trackEcommerce: { subscribe: vi.fn() },
}));
vi.mock('@/src/features/payments/domain/paymentsLaunch', () => ({
  get PAYMENTS_COMING_SOON() { return h.comingSoon; },
  get PAYMENTS_DEV_MODE() { return h.devMode; },
}));

type Sent = { method: string; path: string; body: unknown; auth: string | null };
let sent: Sent[] = [];
let replies: Record<string, { status: number; body: unknown } | 'throw'> = {};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const SELLER: TestUser = { id: 's1' };

beforeEach(() => {
  sent = [];
  replies = {};
  h.user = SELLER;
  h.comingSoon = true;
  h.devMode = true;
  vi.mocked(navigate).mockClear();
  vi.spyOn(tokenService, 'getAccessToken').mockImplementation(() => (h.user ? 'test-token' : null));
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    if (path === '/health') return json({ ok: true });
    const method = (init?.method ?? 'GET').toUpperCase();
    const headers = new Headers(init?.headers);
    const raw = init?.body;
    sent.push({ method, path, body: typeof raw === 'string' ? JSON.parse(raw) : raw ?? null, auth: headers.get('Authorization') });
    const reply = replies[`${method} ${path}`];
    if (reply === 'throw') throw new TypeError('Failed to fetch');
    if (reply) return json(reply.body, reply.status);
    return json({});
  }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

type Props = React.ComponentProps<typeof PaymentWindow>;
function open(overrides: Partial<Props> = {}) {
  const props: Props = {
    isOpen: true,
    onClose: vi.fn(),
    planName: 'Seller Pro',
    planPrice: 20,
    planInterval: 'month',
    userRole: 'private_seller',
    userCountry: 'AL',
    productId: 'seller_pro_monthly',
    onSuccess: vi.fn(),
    onError: vi.fn(),
    ...overrides,
  };
  const view = render(<PaymentWindow {...props} />);
  return { props, ...view };
}

const posts = (path: string) => sent.filter((s) => s.method === 'POST' && s.path === path);
const openCoupon = () => fireEvent.click(screen.getByText('payment:checkout.haveCoupon'));
const couponInput = () => screen.getByPlaceholderText('payment:checkout.enterCouponCode') as HTMLInputElement;
const applyButton = () => screen.getByRole('button', { name: 'payment:checkout.apply' });
async function applyCode(code: string) {
  openCoupon();
  fireEvent.change(couponInput(), { target: { value: code } });
  fireEvent.click(applyButton());
}

describe('PaymentWindow: sign-in and conflicts', () => {
  it('without a token it reports that sign-in is needed and closes', async () => {
    h.user = null;
    const { props, container } = open();
    await waitFor(() => expect(props.onError).toHaveBeenCalledWith('payment:errors.loginRequired'));
    expect(props.onClose).toHaveBeenCalled();
    expect(sent).toHaveLength(0);
    expect(container).toBeTruthy();
  });

  it('renders nothing while closed', () => {
    open({ isOpen: false });
    expect(screen.queryByText('payment:comingSoon.selfServicePayment')).toBeNull();
  });

  it('shows the already-subscribed view for the same active plan', () => {
    h.user = { id: 's1', subscriptionPlan: 'seller_pro_monthly', subscriptionStatus: 'active' };
    const { props } = open();
    expect(screen.getByText('payment:subscription.alreadySubscribed')).toBeTruthy();
    expect(screen.getByText('payment:subscription.alreadyActive')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'payment:subscription.manageSubscription' }));
    expect(props.onClose).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith(paths.account('subscription'));
  });

  it('asks to cancel the yearly plan before switching to the monthly one', () => {
    h.user = { id: 's1', subscriptionPlan: 'seller_pro_yearly', subscriptionStatus: 'active' };
    open();
    expect(screen.getByText('payment:subscription.subscriptionActive')).toBeTruthy();
    expect(screen.getByText('payment:subscription.cancelYearlyFirst')).toBeTruthy();
  });

  it('an inactive subscription is no conflict', () => {
    h.user = { id: 's1', subscriptionPlan: 'seller_pro_monthly', subscriptionStatus: 'canceled' };
    open();
    expect(screen.getByText('payment:comingSoon.selfServicePayment')).toBeTruthy();
  });
});

describe('PaymentWindow: coming soon', () => {
  it('shows the plan, the coupon toggle and the contact-sales link', () => {
    open();
    expect(screen.getByText('payment:checkout.subscribeTo')).toBeTruthy();
    expect(screen.getByText('payment:comingSoon.selfServicePayment')).toBeTruthy();
    const mail = screen.getByText('payment:ui.paymentWindow.salesBalkanestateaiCom').closest('a');
    expect(mail?.getAttribute('href')).toBe('mailto:sales@balkanestateai.com?subject=Subscription%20Request%20-%20BalkanEstate');
    expect(screen.queryByPlaceholderText('payment:checkout.enterCouponCode')).toBeNull();
  });

  it('upper-cases the code and checks its format before asking the server', () => {
    open();
    openCoupon();
    expect((applyButton() as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyPress(couponInput(), { key: 'Enter', code: 'Enter', charCode: 13 });
    expect(screen.getByText('payment:checkout.enterDiscountCode')).toBeTruthy();
    fireEvent.change(couponInput(), { target: { value: 'a!' } });
    expect(couponInput().value).toBe('A!');
    fireEvent.click(applyButton());
    expect(screen.getByText('payment:errors.invalidCodeFormat')).toBeTruthy();
    expect(sent).toHaveLength(0);
  });

  it('applies a valid code and can remove it again', async () => {
    replies['POST /discount-codes/validate'] = { status: 200, body: { valid: true, discount: { discountAmount: 5, finalPrice: 15 } } };
    open();
    await applyCode('save25');
    await screen.findAllByText('payment:checkout.codeApplied');
    expect(posts('/discount-codes/validate')[0].body).toEqual({ code: 'SAVE25', planId: 'seller_pro_monthly', purchaseAmount: 20 });
    expect(screen.getByText('€15.00')).toBeTruthy();
    expect(screen.getByText('€20.00')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'payment:checkout.remove' })[0]);
    expect(couponInput().value).toBe('');
  });

  it.each([
    ['Agent Pro', 'year', 'seller_pro_yearly'],
    ['Buyer Plus', 'month', 'buyer_monthly'],
    ['Enterprise', 'year', 'seller_enterprise_yearly'],
  ] as const)('without a product id, %s / %s is validated as %s', async (planName, planInterval, planId) => {
    open({ productId: undefined, planName, planInterval });
    await applyCode('CODE10');
    await waitFor(() => expect(posts('/discount-codes/validate')).toHaveLength(1));
    expect((posts('/discount-codes/validate')[0].body as { planId?: string }).planId).toBe(planId);
  });

  it("shows the server's reason for a refused code", async () => {
    replies['POST /discount-codes/validate'] = { status: 400, body: { valid: false, message: 'Code expired' } };
    open();
    await applyCode('OLD2024');
    expect(await screen.findByText('Code expired')).toBeTruthy();
  });

  it('falls back to the generic text when the server gives no reason', async () => {
    replies['POST /discount-codes/validate'] = { status: 404, body: {} };
    open();
    await applyCode('NOPE123');
    expect(await screen.findByText('payment:errors.invalidDiscountCode')).toBeTruthy();
  });

  it('says the check failed when the request fails', async () => {
    replies['POST /discount-codes/validate'] = 'throw';
    open();
    await applyCode('NETDOWN');
    expect(await screen.findByText('payment:checkout.validationFailed')).toBeTruthy();
  });

  it('validates a code handed in on open', async () => {
    replies['POST /discount-codes/validate'] = { status: 200, body: { valid: true, discount: { discountAmount: 2, finalPrice: 18 } } };
    open({ initialDiscountCode: 'GAME10' });
    await waitFor(() => expect(posts('/discount-codes/validate')).toHaveLength(1));
    expect(posts('/discount-codes/validate')[0].body).toEqual({ code: 'GAME10', planId: 'seller_pro_monthly', purchaseAmount: 20 });
  });

  it('activates a free subscription with a 100% code', async () => {
    replies['POST /discount-codes/validate'] = { status: 200, body: { valid: true, discount: { discountAmount: 20, finalPrice: 0 } } };
    replies['POST /payments/apply-free-subscription'] = { status: 200, body: { subscriptionId: 'sub_9' } };
    const { props } = open();
    await applyCode('FREE100');
    expect(await screen.findByText('payment:checkout.coupon100Off')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'payment:checkout.activateFreeSubscription' }));
    expect(await screen.findByText('payment:ui.paymentWindow.subscriptionActivated')).toBeTruthy();
    const [free] = posts('/payments/apply-free-subscription');
    expect(free.body).toEqual({ planName: 'Seller Pro', planInterval: 'month', productId: 'seller_pro_monthly', discountCode: 'FREE100' });
    expect(free.auth).toBe('Bearer test-token');
    await waitFor(() => expect(props.onSuccess).toHaveBeenCalledWith('sub_9'), { timeout: 2000 });
  });

  it('shows why a free activation failed and lets the user try again', async () => {
    replies['POST /discount-codes/validate'] = { status: 200, body: { valid: true, discount: { discountAmount: 20, finalPrice: 0 } } };
    replies['POST /payments/apply-free-subscription'] = { status: 409, body: { message: 'Coupon used up' } };
    const { props } = open();
    await applyCode('FREE100');
    fireEvent.click(await screen.findByRole('button', { name: 'payment:checkout.activateFreeSubscription' }));
    expect(await screen.findByText('payment:ui.paymentWindow.activationFailed')).toBeTruthy();
    expect(screen.getByText('Coupon used up')).toBeTruthy();
    expect(props.onError).toHaveBeenCalledWith('Coupon used up');
    fireEvent.click(screen.getByRole('button', { name: 'payment:ui.paymentWindow.tryAgain' }));
    expect(screen.getByRole('button', { name: 'payment:checkout.activateFreeSubscription' })).toBeTruthy();
  });

  it('uses the generic text when the free activation fails without a reason', async () => {
    replies['POST /discount-codes/validate'] = { status: 200, body: { valid: true, discount: { discountAmount: 20, finalPrice: 0 } } };
    replies['POST /payments/apply-free-subscription'] = { status: 500, body: {} };
    open();
    await applyCode('FREE100');
    fireEvent.click(await screen.findByRole('button', { name: 'payment:checkout.activateFreeSubscription' }));
    expect(await screen.findByText('payment:errors.freeSubscriptionFailed')).toBeTruthy();
  });

  it('forgets the applied code when the window closes', async () => {
    replies['POST /discount-codes/validate'] = { status: 200, body: { valid: true, discount: { discountAmount: 5, finalPrice: 15 } } };
    const { props, rerender } = open();
    await applyCode('SAVE25');
    await screen.findAllByText('payment:checkout.codeApplied');
    rerender(<PaymentWindow {...props} isOpen={false} />);
    rerender(<PaymentWindow {...props} isOpen />);
    // The coupon box stays expanded across a close (not reset); only the code is cleared.
    expect(couponInput().value).toBe('');
    expect(screen.queryByText('payment:checkout.codeApplied')).toBeNull();
  });
});

describe('PaymentWindow: paid checkout (after launch)', () => {
  const fakeWindow = () => ({ closed: false, close: vi.fn() }) as unknown as Window;

  beforeEach(() => {
    h.comingSoon = false;
  });

  async function pay() {
    expect(screen.getByText('payment:checkout.secureCheckout')).toBeTruthy();
    const payButton = screen.getByRole('button', { name: 'payment:checkout.continueToPayment' }) as HTMLButtonElement;
    expect(payButton.disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox'));
    expect(payButton.disabled).toBe(false);
    fireEvent.click(payButton);
  }

  it('creates the payment, opens the provider in a popup and waits (dev mode)', async () => {
    replies['POST /payments/create-payment'] = {
      status: 200,
      body: { paymentUrl: 'https://bank.paysera.com/pay/1', sessionId: 'sess_1', orderId: 'ord_1', provider: 'paysera' },
    };
    const popup = vi.fn(() => fakeWindow());
    vi.stubGlobal('open', popup);
    open({ discountPercent: 50 });
    await pay();
    expect(await screen.findByText('payment:inProgress.title')).toBeTruthy();
    expect(screen.getByText('payment:polling.devMode')).toBeTruthy();
    const [created] = posts('/payments/create-payment');
    expect(created.body).toEqual({
      planName: 'Seller Pro', planInterval: 'month', amount: 10, productId: 'seller_pro_monthly',
      countryCode: 'AL', language: navigator.language.split('-')[0],
    });
    expect(created.auth).toBe('Bearer test-token');
    expect(popup).toHaveBeenCalledWith(
      'https://bank.paysera.com/pay/1',
      'PaymentWindow',
      'width=600,height=800,scrollbars=yes,resizable=yes,toolbar=no,menubar=no,location=no,status=no',
    );
    // Dev mode sends no status checks.
    expect(sent.filter((s) => s.method === 'GET')).toHaveLength(0);
  });

  it('sends the applied code and the fallback product id with the payment', async () => {
    replies['POST /discount-codes/validate'] = { status: 200, body: { valid: true, discount: { discountAmount: 5, finalPrice: 15 } } };
    replies['POST /payments/create-payment'] = { status: 200, body: { paymentUrl: 'https://bank.paysera.com/pay/2', sessionId: 's2', provider: 'paysera' } };
    vi.stubGlobal('open', vi.fn(() => fakeWindow()));
    open({ productId: undefined, planName: 'Mystery plan' });
    fireEvent.change(screen.getByPlaceholderText('payment:checkout.enterCode'), { target: { value: 'save25' } });
    fireEvent.click(screen.getByRole('button', { name: 'payment:checkout.apply' }));
    await screen.findByText('payment:checkout.codeApplied');
    await pay();
    await waitFor(() => expect(posts('/payments/create-payment')).toHaveLength(1));
    expect(posts('/payments/create-payment')[0].body).toMatchObject({ amount: 15, productId: 'buyer_monthly', discountCode: 'SAVE25' });
  });

  it('polls the provider until the payment is paid, then reports success', async () => {
    h.devMode = false;
    vi.useFakeTimers({ shouldAdvanceTime: true });
    replies['POST /payments/create-payment'] = { status: 200, body: { paymentUrl: 'https://bank.paysera.com/pay/3', sessionId: 'sess_3', provider: 'paysera' } };
    replies['GET /payments/paysera/verify/sess_3'] = { status: 200, body: { success: true, paymentStatus: 'paid', subscription: { id: 'sub_3' } } };
    vi.stubGlobal('open', vi.fn(() => fakeWindow()));
    const { props } = open();
    await pay();
    expect(await screen.findByText('payment:polling.waitingForPayment')).toBeTruthy();
    expect(sent.filter((s) => s.method === 'GET')).toHaveLength(0);
    await act(async () => { await vi.advanceTimersByTimeAsync(6000); });
    expect(await screen.findByText('payment:success.title')).toBeTruthy();
    const verify = sent.filter((s) => s.method === 'GET');
    expect(verify.map((s) => s.path)).toEqual(['/payments/paysera/verify/sess_3']);
    expect(verify[0].auth).toBe('Bearer test-token');
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(props.onSuccess).toHaveBeenCalledWith('sub_3');
  });

  it('checks the subscription status for other providers', async () => {
    h.devMode = false;
    vi.useFakeTimers({ shouldAdvanceTime: true });
    replies['POST /payments/create-payment'] = { status: 200, body: { paymentUrl: 'https://bank.paysera.com/pay/4', orderId: 'ord_4', provider: 'other' } };
    replies['GET /payments/subscription-status'] = { status: 200, body: { isSubscribed: true, subscriptionStatus: 'active' } };
    vi.stubGlobal('open', vi.fn(() => fakeWindow()));
    const { props } = open();
    await pay();
    await screen.findByText('payment:polling.waitingForPayment');
    await act(async () => { await vi.advanceTimersByTimeAsync(6000); });
    expect(await screen.findByText('payment:success.title')).toBeTruthy();
    expect(sent.filter((s) => s.method === 'GET').map((s) => s.path)).toEqual(['/payments/subscription-status']);
    await act(async () => { await vi.advanceTimersByTimeAsync(2000); });
    expect(props.onSuccess).toHaveBeenCalledWith('ord_4');
  });

  it('goes to the provider in the same tab when the popup is blocked', async () => {
    replies['POST /payments/create-payment'] = { status: 200, body: { paymentUrl: 'https://bank.paysera.com/pay/5', sessionId: 's5', provider: 'paysera' } };
    vi.stubGlobal('open', vi.fn(() => null));
    const original = window.location;
    const fakeLocation = { href: 'http://localhost/pricing', hostname: 'localhost', reload: vi.fn() };
    Object.defineProperty(window, 'location', { value: fakeLocation, configurable: true, writable: true });
    try {
      open();
      await pay();
      await waitFor(() => expect(fakeLocation.href).toBe('https://bank.paysera.com/pay/5'));
    } finally {
      Object.defineProperty(window, 'location', { value: original, configurable: true, writable: true });
    }
  });

  it.each([
    ['the server refuses', { status: 502, body: { message: 'Gateway down' } }, 'Gateway down'],
    ['the server gives no reason', { status: 500, body: {} }, 'payment:errors.sessionCreationFailed'],
    ['the provider address is not trusted', { status: 200, body: { paymentUrl: 'https://evil.example/pay', sessionId: 's6' } }, 'payment:errors.redirectBlocked'],
    ['no provider address comes back', { status: 200, body: { sessionId: 's7' } }, 'payment:errors.noPaymentUrl'],
  ] as const)('shows the error view when %s', async (_case, reply, message) => {
    replies['POST /payments/create-payment'] = reply;
    const popup = vi.fn(() => fakeWindow());
    vi.stubGlobal('open', popup);
    const { props } = open();
    await pay();
    expect(await screen.findByText('payment:errors.title')).toBeTruthy();
    expect(screen.getByText(message)).toBeTruthy();
    expect(props.onError).toHaveBeenCalledWith(message);
    expect(popup).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'common:tryAgain' }));
    expect(screen.getByText('payment:checkout.secureCheckout')).toBeTruthy();
  });
});
