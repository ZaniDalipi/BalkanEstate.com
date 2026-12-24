/**
 * Characterization tests for the promotion picker (P3-B8d), written against the
 * code before the split: what it loads, how it prices a choice (tier, duration,
 * urgent badge, agency discount and allowance, coupon), and which request each
 * way of buying sends: checkout, agency allowance, extension, urgent badge, or a
 * hand-back to the new-listing flow. The network is stubbed at `fetch`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { Property } from '@/src/shared/types';
import PromotionSelector from '@/src/features/promotions/presentation/components/selector/PromotionSelector';
import PromotionModal from '@/src/features/promotions/presentation/components/selector/PromotionModal';
import { tokenService } from '@/src/infrastructure/api/tokenService';

// Harness: the selector's options and the history are queries now, so each
// render gets its own query client. The assertions are unchanged.
const WithQueryClient: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [client] = React.useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};
const render = (ui: React.ReactElement) => rtlRender(ui, { wrapper: WithQueryClient });


const h = vi.hoisted(() => ({ redirect: vi.fn((_url: string): string | null => null) }));
vi.mock('@/src/shared/utils/security', async (orig) => ({ ...(await orig<object>()), validatePaymentRedirectUrl: h.redirect }));

type Call = { method: string; path: string; body: unknown };
let calls: Call[] = [];
let replies: Record<string, () => Response>;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const sent = (method: string, path: string) => calls.filter((c) => c.method === method && c.path === path);

const tiers = {
  tiers: {
    featured: { id: 'featured', name: 'Featured Plan', description: 'f', features: ['Top'], icon: '', color: '' },
    highlight: { id: 'highlight', name: 'Highlight Plan', description: 'h', features: [], icon: '', color: '', highlight: true },
    premium: { id: 'premium', name: 'Premium Plan', description: 'p', features: [], icon: '', color: '' },
  },
  pricing: [
    { tierId: 'featured', duration: 30, price: 10 },
    { tierId: 'featured', duration: 15, price: 6 },
    { tierId: 'highlight', duration: 30, price: 20 },
    { tierId: 'premium', duration: 30, price: 40 },
    { tierId: 'premium', duration: 7, price: 12 },
  ],
  urgentModifier: { id: 'urgent', name: 'Urgent Badge', description: 'u', price: 3, badgeColor: 'red', canCombineWith: [] },
  agencyAllocations: [],
};
const allocation = (discountPercentage = 0, featured = 2) => ({
  allocation: {
    plan: { planId: 'pro', planName: 'Pro', monthlyFeaturedAds: 5, monthlyHighlightAds: 3, monthlyPremiumAds: 1, discountPercentage },
    usage: { featured: 0, highlight: 0, premium: 0 },
    remaining: { featured, highlight: 0, premium: 0 },
  },
  agency: {},
});

const total = () => screen.getByText(/common:promotions\.total/).nextElementSibling?.textContent ?? '';
const buy = (label = 'common:promotions.continuePrice') => fireEvent.click(screen.getByRole('button', { name: new RegExp(label.replace(/\./g, '\\.')) }));
const loaded = () => screen.findByText('common:promotions.promoteYourListing');

beforeEach(() => {
  calls = [];
  tokenService.setAccessToken('test-token');
  h.redirect.mockReset().mockReturnValue(null);
  replies = {
    'GET /promotions/tiers': () => json(tiers),
    'GET /promotions/agency/allocation': () => json({ message: 'Not an agency owner' }, 403),
  };
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const method = init?.method ?? 'GET';
    calls.push({ method, path: path + url.search, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const reply = replies[`${method} ${path}`];
    return reply ? reply() : json({});
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  tokenService.clearTokens();
});

describe('loading', () => {
  it('asks for the tiers, then the agency allowance, and carries on without an allowance', async () => {
    render(<PromotionSelector propertyId="p1" onSkip={vi.fn()} />);
    await loaded();
    expect(sent('GET', '/promotions/tiers')).toHaveLength(1);
    expect(sent('GET', '/promotions/agency/allocation')).toHaveLength(1);
    ['Featured Plan', 'Highlight Plan', 'Premium Plan'].forEach((n) => expect(screen.getByText(n)).toBeTruthy());
    expect(screen.getByText('common:promotions.mostPopular')).toBeTruthy();
    // Nothing chosen yet: only the way out.
    expect(screen.queryByText('common:promotions.selectDuration')).toBeNull();
    expect(screen.getByRole('button', { name: 'common:promotions.skipForNow' })).toBeTruthy();
  });

  it('shows why the tiers did not load and offers to skip', async () => {
    replies['GET /promotions/tiers'] = () => json({ message: 'down' }, 500);
    const onSkip = vi.fn();
    render(<PromotionSelector propertyId="p1" onSkip={onSkip} />);
    expect(await screen.findByText('Failed to load promotion options')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'common:promotions.skipForNow' }));
    expect(onSkip).toHaveBeenCalled();
  });
});

describe('pricing', () => {
  it('prices the tier for the chosen duration and adds the urgent badge', async () => {
    render(<PromotionSelector propertyId="p1" onSkip={vi.fn()} />);
    await loaded();
    fireEvent.click(screen.getByText('Featured Plan'));
    expect(total()).toBe('€10.00');
    fireEvent.click(screen.getByText('15 common:promotions.days'));
    expect(total()).toBe('€6.00');
    fireEvent.click(screen.getByRole('checkbox', { name: /Urgent Badge/ }));
    expect(total()).toBe('€9.00');
    fireEvent.click(screen.getByText('Premium Plan'));
    // Premium has no 15-day price: the base is 0, the badge stays.
    expect(total()).toBe('€3.00');
  });

  it('takes the agency discount off the price', async () => {
    replies['GET /promotions/agency/allocation'] = () => json(allocation(50, 0));
    render(<PromotionSelector propertyId="p1" onSkip={vi.fn()} />);
    await loaded();
    fireEvent.click(screen.getByText('Highlight Plan'));
    await waitFor(() => expect(total()).toBe('€10.00'));
    expect(screen.getByText('-€10.00')).toBeTruthy();
    // No highlight left in the allowance: it is not offered.
    expect(screen.queryByRole('checkbox', { name: /useAgencyAllocation/ })).toBeNull();
  });

  it('checks a coupon after a pause and takes its discount off', async () => {
    replies['POST /coupons/validate'] = () => json({ valid: true, discount: 4, discountType: 'fixed', discountValue: 4 });
    render(<PromotionSelector propertyId="p1" onSkip={vi.fn()} />);
    await loaded();
    fireEvent.click(screen.getByText('Featured Plan'));
    fireEvent.change(screen.getByPlaceholderText('common:promotions.enterCode'), { target: { value: 'save4' } });
    expect((screen.getByPlaceholderText('common:promotions.enterCode') as HTMLInputElement).value).toBe('SAVE4');
    await waitFor(() => expect(sent('POST', '/coupons/validate')).toHaveLength(1));
    expect(sent('POST', '/coupons/validate')[0].body).toEqual({ couponCode: 'SAVE4', promotionTier: 'featured', price: 10, duration: 30 });
    await waitFor(() => expect(total()).toBe('€6.00'));
    expect(screen.getByText('common:promotions.couponApplied')).toBeTruthy();
  });

  it('shows the reason a coupon was refused', async () => {
    replies['POST /coupons/validate'] = () => json({ valid: false, error: 'Coupon expired' });
    render(<PromotionSelector propertyId="p1" onSkip={vi.fn()} />);
    await loaded();
    fireEvent.click(screen.getByText('Featured Plan'));
    fireEvent.change(screen.getByPlaceholderText('common:promotions.enterCode'), { target: { value: 'OLD' } });
    expect(await screen.findByText('Coupon expired')).toBeTruthy();
    expect(total()).toBe('€10.00');
  });
});

describe('buying for an existing listing', () => {
  it('starts a checkout and goes to the payment page it returns', async () => {
    replies['POST /promotions/checkout'] = () => json({ success: true, url: 'https://pay.example/s/1' });
    h.redirect.mockReturnValue('#paid');
    render(<PromotionSelector propertyId="p1" onSkip={vi.fn()} />);
    await loaded();
    fireEvent.click(screen.getByText('Featured Plan'));
    fireEvent.click(screen.getByRole('checkbox', { name: /Urgent Badge/ }));
    buy();
    await waitFor(() => expect(window.location.hash).toBe('#paid'));
    expect(sent('POST', '/promotions/checkout')[0].body).toEqual({ propertyId: 'p1', promotionTier: 'featured', duration: 30, hasUrgentBadge: true });
    expect(h.redirect).toHaveBeenCalledWith('https://pay.example/s/1');
    window.location.hash = '';
  });

  it('refuses a payment address that fails the check', async () => {
    replies['POST /promotions/checkout'] = () => json({ success: true, url: 'https://evil.example' });
    render(<PromotionSelector propertyId="p1" onSkip={vi.fn()} />);
    await loaded();
    fireEvent.click(screen.getByText('Featured Plan'));
    buy();
    expect(await screen.findByText('payment:errors.redirectBlocked')).toBeTruthy();
  });

  it('activates a free promotion and reports success, then calls back', async () => {
    replies['POST /promotions/checkout'] = () => json({ success: true, isFree: true });
    const onSuccess = vi.fn();
    render(<PromotionSelector propertyId="p1" onSkip={vi.fn()} onSuccess={onSuccess} />);
    await loaded();
    fireEvent.click(screen.getByText('Featured Plan'));
    buy();
    expect(await screen.findByText('Promotion activated (free with coupon)!')).toBeTruthy();
    await waitFor(() => expect(onSuccess).toHaveBeenCalled(), { timeout: 2500 });
  });

  it('says so when the checkout returns no payment page', async () => {
    render(<PromotionSelector propertyId="p1" onSkip={vi.fn()} />);
    await loaded();
    fireEvent.click(screen.getByText('Featured Plan'));
    buy();
    expect(await screen.findByText('Failed to create payment session. Please try again.')).toBeTruthy();
  });

  it('shows the server message when the checkout fails', async () => {
    replies['POST /promotions/checkout'] = () => json({ message: 'Listing not active' }, 400);
    render(<PromotionSelector propertyId="p1" onSkip={vi.fn()} />);
    await loaded();
    fireEvent.click(screen.getByText('Featured Plan'));
    buy();
    expect(await screen.findByText('Listing not active')).toBeTruthy();
  });

  it('uses the agency allowance for free and tells the agency page', async () => {
    replies['GET /promotions/agency/allocation'] = () => json(allocation());
    replies['POST /promotions'] = () => json({ success: true, promotionCoupons: { featured: 1 } });
    const used = vi.fn();
    window.addEventListener('agency-coupon-used', used);
    render(<PromotionSelector propertyId="p1" onSkip={vi.fn()} />);
    await loaded();
    fireEvent.click(screen.getByText('Featured Plan'));
    fireEvent.click(await screen.findByRole('checkbox', { name: /useAgencyAllocation/ }));
    expect(total()).toContain('€0.00');
    // With the allowance the coupon box goes away.
    expect(screen.queryByPlaceholderText('common:promotions.enterCode')).toBeNull();
    buy();
    expect(await screen.findByText('Promotion activated successfully!')).toBeTruthy();
    expect(sent('POST', '/promotions')[0].body).toEqual({ propertyId: 'p1', promotionTier: 'featured', duration: 30, hasUrgentBadge: false, useAgencyAllocation: true });
    expect((used.mock.calls[0][0] as CustomEvent).detail).toEqual({ promotionCoupons: { featured: 1 } });
    window.removeEventListener('agency-coupon-used', used);
  });
});

describe('other modes', () => {
  it('hands the choice back to the new-listing flow instead of buying', async () => {
    const onPaymentSuccess = vi.fn();
    render(<PromotionSelector pendingPropertyData={{ id: 'new' } as Property} onPaymentSuccess={onPaymentSuccess} onSkip={vi.fn()} onBack={vi.fn()} />);
    await loaded();
    expect(screen.getByRole('button', { name: 'common:promotions.postWithoutPromotion' })).toBeTruthy();
    expect(screen.getByText('common:promotions.promoteFromDashboard')).toBeTruthy();
    fireEvent.click(screen.getByText('Premium Plan'));
    fireEvent.click(screen.getByText('7 common:promotions.days'));
    buy();
    expect(onPaymentSuccess).toHaveBeenCalledWith({ tier: 'premium', duration: 7, hasUrgent: false, couponCode: undefined });
    expect(calls.filter((c) => c.method === 'POST' && c.path.startsWith('/promotions'))).toHaveLength(0);
  });

  it('extends a promotion by the listing id and shows the new end date', async () => {
    replies['POST /promotions/p1/extend'] = () => json({ success: true, isFree: true, newEndDate: '2027-02-01T00:00:00Z' });
    render(<PromotionSelector propertyId="p1" onSkip={vi.fn()} isExtension currentTier="highlight" currentEndDate={new Date('2027-01-01T00:00:00Z')} />);
    expect(await screen.findByText('common:promotions.extendPromotion')).toBeTruthy();
    // No tier cards, no urgent badge, no allowance: the current tier is priced.
    expect(screen.queryByText('Featured Plan')).toBeNull();
    expect(screen.queryByRole('checkbox', { name: /Urgent Badge/ })).toBeNull();
    expect(total()).toBe('€20.00');
    buy('common:promotions.extendDays');
    expect(await screen.findByText(/^Promotion extended successfully! New end date: /)).toBeTruthy();
    expect(sent('POST', '/promotions/p1/extend')[0].body).toEqual({ duration: 30 });
  });

  it('adds the urgent badge for free with a full coupon', async () => {
    replies['POST /coupons/validate'] = () => json({ valid: true, discount: 3 });
    replies['POST /promotions/promo1/add-urgent'] = () => json({ success: true, isFree: true });
    render(<PromotionSelector propertyId="p1" promotionId="promo1" onSkip={vi.fn()} focusUrgent currentTier="featured" currentEndDate={new Date(Date.now() + 86_400_000)} />);
    expect(await screen.findByText('common:promotions.urgentBadgeDescription')).toBeTruthy();
    // Ticked from the start; priced as the badge alone.
    expect((screen.getByRole('checkbox', { name: /Urgent Badge/ }) as HTMLInputElement).checked).toBe(true);
    expect(total()).toBe('€3.00');
    fireEvent.change(screen.getByPlaceholderText('common:promotions.enterCode'), { target: { value: 'FREEBADGE' } });
    await waitFor(() => expect(total()).toBe('€0.00'));
    buy('common:promotions.addUrgentBadgePrice');
    expect(await screen.findByText('Urgent badge added successfully!')).toBeTruthy();
    expect(sent('POST', '/promotions/promo1/add-urgent')[0].body).toEqual({ couponCode: 'FREEBADGE' });
  });

  it('sends a paid urgent badge through the checkout for the current tier', async () => {
    render(<PromotionSelector propertyId="p1" promotionId="promo1" onSkip={vi.fn()} focusUrgent currentTier="featured" currentEndDate={new Date(Date.now() + 86_400_000)} />);
    await screen.findByText('common:promotions.urgentBadgeDescription');
    buy('common:promotions.addUrgentBadgePrice');
    await screen.findByText('Failed to create payment session. Please try again.');
    expect(sent('POST', '/promotions/promo1/add-urgent')).toHaveLength(0);
    expect(sent('POST', '/promotions/checkout')[0].body).toEqual({ propertyId: 'p1', promotionTier: 'featured', duration: 30, hasUrgentBadge: true });
  });

  it('asks for at least one option when the badge is unticked', async () => {
    render(<PromotionSelector propertyId="p1" promotionId="promo1" onSkip={vi.fn()} focusUrgent currentTier="featured" currentEndDate={new Date(Date.now() + 86_400_000)} />);
    await screen.findByText('common:promotions.urgentBadgeDescription');
    fireEvent.click(screen.getByRole('checkbox', { name: /Urgent Badge/ }));
    buy('common:promotions.addUrgentBadgePrice');
    expect(await screen.findByText('Please select at least one option')).toBeTruthy();
  });

  it('offers tier upgrades in urgent mode and marks the current one', async () => {
    render(<PromotionSelector propertyId="p1" promotionId="promo1" onSkip={vi.fn()} focusUrgent currentTier="highlight" hasUrgentBadge currentEndDate={new Date(Date.now() + 86_400_000)} />);
    expect(await screen.findByText('common:promotions.alreadyHasUrgentDescription')).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: /Urgent Badge/ })).toBeNull();
    fireEvent.click(screen.getByRole('checkbox', { name: /showUpgradeOptions/ }));
    expect(screen.getByText('common:promotions.current')).toBeTruthy();
    expect(screen.getAllByText('common:promotions.upgrade')).toHaveLength(1);
    fireEvent.click(screen.getByText('Premium Plan'));
    expect(total()).toBe('€40.00');
  });

  it('tells the owner to extend first when the promotion has ended', async () => {
    const onSkip = vi.fn();
    render(<PromotionSelector propertyId="p1" promotionId="promo1" onSkip={onSkip} focusUrgent currentTier="featured" currentEndDate={new Date(Date.now() - 86_400_000)} />);
    expect(await screen.findByText('common:promotions.promotionExpired')).toBeTruthy();
    expect(screen.queryByText(/common:promotions\.total/)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'common:promotions.closeAndExtend' }));
    expect(onSkip).toHaveBeenCalled();
  });
});

describe('PromotionModal', () => {
  it('renders nothing while closed', () => {
    const { container } = render(<PromotionModal isOpen={false} onClose={vi.fn()} propertyId="p1" />);
    expect(container.innerHTML).toBe('');
    expect(calls).toHaveLength(0);
  });

  it('closes on skip, and on success calls back and closes', async () => {
    replies['POST /promotions/checkout'] = () => json({ success: true, isFree: true });
    const onClose = vi.fn();
    const onSuccess = vi.fn();
    render(<PromotionModal isOpen onClose={onClose} onSuccess={onSuccess} propertyId="p1" elevated />);
    await loaded();
    fireEvent.click(screen.getByRole('button', { name: 'common:ui.promotionModal.closeModal' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByText('Featured Plan'));
    buy();
    await waitFor(() => expect(onSuccess).toHaveBeenCalled(), { timeout: 2500 });
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
