/**
 * Characterization tests for the pricing page itself, written before the P3-B8b-3
 * split and kept unchanged after it. They pin the wiring between the state hook and
 * the sections: the loading placeholders, the tabs, the checkout opened with the
 * chosen plan (and a game code only for the plans it applies to), the game-discount
 * banner, the contact menu, and the legal links. The network is stubbed at `fetch`.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import PricingPage from '@/src/features/pricing/PricingPage.page';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { dialogsDirect, recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

const h = vi.hoisted(() => ({
  user: null as null | Record<string, unknown>,
  discount: null as null | { code: string; proYearly: number },
  dispatch: vi.fn(),
  navigate: vi.fn(),
  paymentProps: [] as Array<Record<string, unknown>>,
}));

vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({
    state: { currentUser: h.user, isAuthenticated: !!h.user, activeDiscount: h.discount },
    dispatch: h.dispatch,
    checkAuthStatus: vi.fn(async () => undefined),
  }),
}));
vi.mock('@/src/app/router/navigation', () => ({ navigate: (...args: unknown[]) => h.navigate(...args), goBack: vi.fn() }));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => null }));
vi.mock('@/src/features/developments', () => ({ ResidencePricingSection: () => <div data-testid="residence-pricing" /> }));
vi.mock('@/src/features/payments/PaymentWindow.lazy', () => ({
  default: (props: Record<string, unknown>) => {
    h.paymentProps.push(props);
    return props.isOpen ? <div data-testid="payment-window">{String(props.planName)}</div> : null;
  },
}));

const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
const product = (productId: string, over: Record<string, unknown> = {}) => ({
  id: productId, productId, name: productId, price: 20, currency: 'EUR', billingPeriod: 'monthly',
  features: [], targetRole: 'seller', displayOrder: 1, ...over,
});
let paths: string[] = [];

beforeEach(() => {
  paths = [];
  h.user = null;
  h.discount = null;
  h.dispatch = vi.fn();
  h.navigate = vi.fn();
  h.paymentProps = [];
  window.history.replaceState(null, '', '/pricing');
  vi.spyOn(tokenService, 'getAccessToken').mockImplementation(() => (h.user ? 'test-token' : null));
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '') + url.search;
    paths.push(path);
    if (path === '/products') {
      return json({ products: [
        product('seller_pro_monthly', { name: 'Pro Monthly' }),
        product('seller_pro_yearly', { name: 'Pro Yearly', price: 200, billingPeriod: 'yearly' }),
        product('buyer_pro_monthly', { name: 'Buyer', price: 5, targetRole: 'buyer' }),
      ] });
    }
    if (path === '/promotion-plans') return json({ plans: [] });
    if (path === '/properties/my/listings') return json({ properties: [{ _id: 'L1', title: 'Flat', price: 1 }] });
    return json({});
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><PricingPage /></QueryClientProvider>);
}
const tab = (key: string) => screen.getAllByText(key)[0].closest('button') as HTMLButtonElement;
const getStarted = () => screen.getAllByRole('button').filter((b) => /pricing:buttons\.getStarted/.test(b.textContent ?? ''));

describe('PricingPage', () => {
  it('shows placeholders, then the seller plans and the residence pricing', async () => {
    const { container } = show();
    expect(container.querySelectorAll('.bg-white.rounded-2xl.p-6.shadow-lg')).toHaveLength(3);
    await waitFor(() => expect(getStarted()).toHaveLength(2));
    expect(screen.getByTestId('residence-pricing')).toBeInTheDocument();
    expect(screen.queryByText('pricing:noPlans')).not.toBeInTheDocument();
  });

  it('opens the checkout with the chosen plan and the user\'s details', async () => {
    h.user = { id: 'u1', role: 'private_seller', email: 'a@b.c', country: 'AL' };
    show();
    await waitFor(() => expect(getStarted()).toHaveLength(2));
    fireEvent.click(getStarted()[0]);
    expect(screen.getByTestId('payment-window')).toHaveTextContent('Pro Yearly');
    const props = h.paymentProps.at(-1)!;
    expect(props).toMatchObject({
      isOpen: true, planName: 'Pro Yearly', planPrice: 200, planInterval: 'year', productId: 'seller_pro_yearly',
      userRole: 'private_seller', userEmail: 'a@b.c', userCountry: 'AL', initialDiscountCode: undefined,
    });
    (props.onClose as () => void)();
    await waitFor(() => expect(screen.queryByTestId('payment-window')).not.toBeInTheDocument());
  });

  it('shows a won game code and hands it to the checkout for the plans it covers', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    h.discount = { code: 'WIN20', proYearly: 20 };
    dialogsDirect.setActiveDiscount(h.discount as never);
    show();
    await waitFor(() => expect(getStarted()).toHaveLength(2));
    expect(screen.getByText('pricing:gameDiscount.title')).toBeInTheDocument();
    fireEvent.click(getStarted()[1]);
    expect(h.paymentProps.at(-1)).toMatchObject({ productId: 'seller_pro_monthly', initialDiscountCode: 'WIN20', userCountry: 'RS' });
  });

  it('switches tabs: buyer plans, listing promotion (with the user\'s listings) and agency', async () => {
    h.user = { id: 'u1', role: 'private_seller' };
    show();
    await waitFor(() => expect(getStarted()).toHaveLength(2));
    fireEvent.click(tab('pricing:tabs.forBuyers'));
    expect(screen.queryByTestId('residence-pricing')).not.toBeInTheDocument();
    fireEvent.click(tab('pricing:tabs.listingHighlight'));
    await waitFor(() => expect(paths).toContain('/properties/my/listings'));
    fireEvent.click(tab('pricing:tabs.agencyFeature'));
    expect(screen.getByTestId('residence-pricing')).toBeInTheDocument();
    expect(screen.queryByText('pricing:noPlans')).not.toBeInTheDocument();
  });

  it('opens the contact menu with the sales email and phone', async () => {
    const { container } = show();
    fireEvent.click(screen.getByText('pricing:contact.contactSales').closest('button')!);
    const mail = container.querySelector('a[href^="mailto:"]') as HTMLAnchorElement;
    const tel = container.querySelector('a[href^="tel:"]') as HTMLAnchorElement;
    expect(mail.getAttribute('href')).toMatch(/\?subject=BalkanEstate%20Pricing%20Inquiry$/);
    expect(tel.getAttribute('href')).not.toMatch(/\s/);
    expect(mail.parentElement?.className).toContain('opacity-100');
  });

  it('links to the legal pages and goes back home', async () => {
    show();
    fireEvent.click(screen.getByText('pricing:legal.termsOfService').closest('button')!);
    expect(h.navigate).toHaveBeenLastCalledWith(expect.stringMatching(/terms/));
    fireEvent.click(screen.getByText('common:back').closest('button')!);
    expect(h.navigate).toHaveBeenLastCalledWith(expect.any(String), { direction: 'back' });
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.dispatch);
});
