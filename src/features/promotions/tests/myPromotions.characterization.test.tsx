/**
 * Characterization tests for My Promotions (P3-B8d), written against the code
 * before the split: how `GET /promotions` becomes the cards, counts and tabs; the
 * card's banners, countdown and actions (view, extend, urgent badge, history,
 * auto-extend and its payment); the listing picker; and the history dialog.
 * The network is stubbed at `fetch`; the listings hook and navigation are mocked.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React from 'react';
import { fireEvent, render as rtlRender, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MyPromotions from '@/src/features/promotions/MyPromotions.lazy';
import PromotionHistoryModal from '@/src/features/promotions/presentation/components/history/PromotionHistoryModal';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { paths } from '@/src/app/router/paths';

// Harness: the selector's options and the history are queries now, so each
// render gets its own query client. The assertions are unchanged.
const WithQueryClient: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [client] = React.useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};
const render = (ui: React.ReactElement) => rtlRender(ui, { wrapper: WithQueryClient });


const h = vi.hoisted(() => ({
  navigate: vi.fn(),
  listings: [] as unknown[],
}));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: h.navigate }));
vi.mock('@/src/features/properties', async (orig) => ({
  ...(await orig<object>()),
  useMyListings: () => ({ listings: h.listings, isLoading: false }),
}));

type Call = { method: string; path: string; body: unknown };
let calls: Call[] = [];
let replies: Record<string, () => Response>;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const sent = (method: string, path: string) => calls.filter((c) => c.method === method && c.path === path);

const DAY = 86_400_000;
const iso = (offset: number) => new Date(Date.now() + offset).toISOString();
const promo = (id: string, over: Record<string, unknown> = {}, prop: Record<string, unknown> = {}) => ({
  _id: `promo-${id}`,
  promotionTier: 'featured',
  startDate: iso(-5 * DAY),
  endDate: iso(20 * DAY),
  isActive: true,
  hasUrgentBadge: false,
  autoExtend: false,
  propertyId: {
    _id: id, title: `Flat ${id}`, price: 100000, city: 'Tirana', country: 'Albania', status: 'active',
    images: [{ url: 'https://img.example/a.jpg' }], sellerId: { _id: 'u1', name: 'Sali', role: 'agent' },
    ...prop,
  },
  ...over,
});
const promotions = () => [
  promo('p1'),
  promo('p2', { promotionTier: 'premium', hasUrgentBadge: true, endDate: iso(2 * DAY) }),
  promo('p3', { promotionTier: 'highlight', endDate: iso(-DAY), isActive: false }),
];

const renderPage = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return rtlRender(<QueryClientProvider client={client}><MyPromotions /></QueryClientProvider>);
};
const card = (title: string) => screen.getByText(title).closest('div.bg-white.rounded-xl') as HTMLElement;

beforeEach(() => {
  calls = [];
  tokenService.setAccessToken('test-token');
  h.navigate.mockClear();
  h.listings = [];
  replies = {
    'GET /promotions': () => json({ promotions: promotions() }),
    'GET /promotions/tiers': () => json({ tiers: Object.fromEntries(['featured', 'highlight', 'premium'].map((t) => [t, { name: t, description: '', features: [] }])), pricing: [], urgentModifier: { name: 'Urgent', price: 1 }, agencyAllocations: [] }),
  };
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const method = init?.method ?? 'GET';
    calls.push({ method, path, body: init?.body ? JSON.parse(String(init.body)) : undefined });
    const reply = replies[`${method} ${path}`];
    return reply ? reply() : json({});
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  tokenService.clearTokens();
});

describe('the page', () => {
  it('counts active promotions per tier and lists the active ones first', async () => {
    renderPage();
    expect(await screen.findByText('Flat p1')).toBeTruthy();
    expect(sent('GET', '/promotions')).toHaveLength(1);
    expect(screen.getByText('account:promotions.active (2)')).toBeTruthy();
    expect(screen.getByText('account:promotions.expired (1)')).toBeTruthy();
    expect(screen.getByText('account:promotions.all (3)')).toBeTruthy();
    expect(screen.getByText('Flat p2')).toBeTruthy();
    expect(screen.queryByText('Flat p3')).toBeNull();
    // Per-tier counts of active promotions: premium 1, highlight 0, featured 1.
    const stat = (label: string) => screen.getByText(new RegExp(label.replace(/\./g, '\\.'))).previousElementSibling?.textContent;
    expect(stat('account:promotions.activePromotions')).toBe('2');
    expect(stat('account:promotions.premiumPremiere')).toBe('1');
    expect(stat('account:promotions.highlight')).toBe('0');
    expect(stat('account:promotions.featured$')).toBe('1');
  });

  it('switches between active, ended and all', async () => {
    renderPage();
    await screen.findByText('Flat p1');
    fireEvent.click(screen.getByText('account:promotions.expired (1)'));
    expect(screen.getByText('Flat p3')).toBeTruthy();
    expect(screen.queryByText('Flat p1')).toBeNull();
    fireEvent.click(screen.getByText('account:promotions.all (3)'));
    ['Flat p1', 'Flat p2', 'Flat p3'].forEach((t) => expect(screen.getByText(t)).toBeTruthy());
  });

  it('refreshes on demand', async () => {
    renderPage();
    await screen.findByText('Flat p1');
    fireEvent.click(screen.getByTitle('common:ui.myPromotions.refreshPromotions'));
    await waitFor(() => expect(sent('GET', '/promotions')).toHaveLength(2));
  });

  it('offers to promote a listing when nothing is active, picking from active listings only', async () => {
    replies['GET /promotions'] = () => json({ promotions: [] });
    h.listings = [
      { id: 'l1', title: 'Open flat', city: 'Tirana', country: 'Albania', price: 50000, status: 'active', imageUrl: '' },
      { id: 'l2', title: 'Sold flat', city: 'Tirana', country: 'Albania', price: 50000, status: 'sold', imageUrl: '' },
    ];
    renderPage();
    expect(await screen.findByText('account:promotions.noActive')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'account:promotions.promoteButton' }));
    expect(screen.getByText('Open flat')).toBeTruthy();
    expect(screen.queryByText('Sold flat')).toBeNull();
    fireEvent.click(screen.getByText('Open flat'));
    // The full-screen promotion picker opens for that listing.
    expect(await screen.findByText('common:promotions.promoteYourListing')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'common:ui.promotionModal.closeModal' })).toBeTruthy();
  });

  it('shows the empty notes for ended and all', async () => {
    replies['GET /promotions'] = () => json({ promotions: [] });
    renderPage();
    await screen.findByText('account:promotions.noActive');
    fireEvent.click(screen.getByText('account:promotions.expired (0)'));
    expect(screen.getByText('account:promotions.noExpired')).toBeTruthy();
    expect(screen.getByText('account:promotions.historyHint')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'account:promotions.promoteButton' })).toBeNull();
  });
});

describe('a promotion card', () => {
  it('shows the tier, place, price, time left and auto-extend switch', async () => {
    renderPage();
    const c = card(await screen.findByText('Flat p1').then((e) => e.textContent!));
    expect(within(c).getByText('seller:promotionCard.tiers.featured')).toBeTruthy();
    expect(within(c).getByText('Tirana, Albania')).toBeTruthy();
    expect(within(c).getByText('promotionCard.timeRemaining')).toBeTruthy();
    expect(within(c).getByText('promotionCard.days')).toBeTruthy();
    expect((within(c).getByRole('checkbox') as HTMLInputElement).checked).toBe(false);
    expect(within(c).getByRole('button', { name: /promotionCard\.addUrgent/ })).toBeTruthy();
  });

  it('warns when a promotion ends within three days, and shows the urgent badge', async () => {
    renderPage();
    const c = card((await screen.findByText('Flat p2')).textContent!);
    expect(within(c).getByText('promotionCard.expiringIn_other')).toBeTruthy();
    expect(within(c).getByText('promotionCard.urgentBadge')).toBeTruthy();
    expect(within(c).queryByRole('button', { name: /promotionCard\.addUrgent/ })).toBeNull();
    fireEvent.click(within(c).getByRole('button', { name: 'promotionCard.extendNow' }));
    expect(await screen.findByText('common:promotions.extendPromotion')).toBeTruthy();
  });

  it('marks an ended promotion and locks its auto-extend', async () => {
    renderPage();
    await screen.findByText('Flat p1');
    fireEvent.click(screen.getByText('account:promotions.expired (1)'));
    const c = card('Flat p3');
    expect(within(c).getByText('promotionCard.expired')).toBeTruthy();
    expect((within(c).getByRole('checkbox') as HTMLInputElement).disabled).toBe(true);
    expect(within(c).getByText('promotionCard.enableAutoExtend')).toBeTruthy();
  });

  it('opens the listing', async () => {
    renderPage();
    const c = card((await screen.findByText('Flat p1')).textContent!);
    fireEvent.click(within(c).getByRole('button', { name: 'promotionCard.viewListing' }));
    expect(h.navigate).toHaveBeenCalledWith(paths.property('p1'));
  });

  it('opens the extension and the urgent-badge pickers', async () => {
    renderPage();
    const c = card((await screen.findByText('Flat p1')).textContent!);
    fireEvent.click(within(c).getByRole('button', { name: /promotionCard\.extend$/ }));
    expect(await screen.findByText('common:promotions.extendPromotion')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'common:promotions.cancel' }));
    await waitFor(() => expect(screen.queryByText('common:promotions.extendPromotion')).toBeNull());
    fireEvent.click(within(card('Flat p1')).getByRole('button', { name: /promotionCard\.addUrgent/ }));
    expect(await screen.findByText('common:promotions.urgentBadgeDescription')).toBeTruthy();
  });

  it('turns auto-extend on and says so', async () => {
    replies['PUT /promotions/promo-p1/auto-extend'] = () => json({ success: true, message: 'ok' });
    renderPage();
    const c = card((await screen.findByText('Flat p1')).textContent!);
    fireEvent.click(within(c).getByRole('checkbox'));
    expect(await screen.findByText('common:ui.myPromotions.autoExtendEnabledYourPromotion')).toBeTruthy();
    expect(sent('PUT', '/promotions/promo-p1/auto-extend')[0].body).toEqual({ autoExtend: true });
    // Refetched after the change.
    await waitFor(() => expect(sent('GET', '/promotions').length).toBeGreaterThan(1));
  });

  it('explains a refused auto-extend on an ended promotion, and shows other errors as sent', async () => {
    replies['PUT /promotions/promo-p1/auto-extend'] = () => json({ message: 'Promotion has expired' }, 400);
    renderPage();
    fireEvent.click(within(card((await screen.findByText('Flat p1')).textContent!)).getByRole('checkbox'));
    expect(await screen.findByText('common:ui.myPromotions.thisPromotionHasExpiredUse')).toBeTruthy();
    replies['PUT /promotions/promo-p1/auto-extend'] = () => json({ message: 'Nope' }, 400);
    fireEvent.click(within(card('Flat p1')).getByRole('checkbox'));
    expect(await screen.findByText('Nope')).toBeTruthy();
  });

  it('completes a pending auto-extend payment, or says payments are coming', async () => {
    replies['GET /promotions'] = () => json({ promotions: [promo('p1', { autoExtendStatus: 'pending', autoExtendCheckoutUrl: 'https://pay' })] });
    replies['GET /promotions/promo-p1/auto-extend-checkout'] = () => json({ success: false });
    renderPage();
    await screen.findByText('promotionCard.autoExtendReady');
    fireEvent.click(screen.getByRole('button', { name: 'promotionCard.completePayment' }));
    expect(await screen.findByText('common:ui.myPromotions.paymentsComingSoonAutoExtend')).toBeTruthy();
    replies['GET /promotions/promo-p1/auto-extend-checkout'] = () => json({ success: true, url: '#auto-paid' });
    fireEvent.click(screen.getByRole('button', { name: 'promotionCard.completePayment' }));
    await waitFor(() => expect(window.location.hash).toBe('#auto-paid'));
    window.location.hash = '';
  });

  it('opens the promotion history', async () => {
    replies['GET /promotions/property/p1/history'] = () => json({ history: [], totals: { totalPromotions: 4, totalSpent: 12.5, totalDaysPromoted: 60, totalViews: 900, totalInquiries: 7 } });
    renderPage();
    const c = card((await screen.findByText('Flat p1')).textContent!);
    fireEvent.click(within(c).getByTitle('common:ui.promotedPropertyCard.viewPromotionHistory'));
    expect(await screen.findByText('€12.50')).toBeTruthy();
    expect(screen.getByText('seller:promotionHistory.title')).toBeTruthy();
  });
});

describe('PromotionHistoryModal', () => {
  const item = (over: Record<string, unknown> = {}) => ({
    _id: 'h1', tier: 'premium', tierInfo: { name: 'Premium', color: '' }, startDate: '2026-01-01', endDate: '2026-01-31', duration: 30,
    hasUrgentBadge: true, price: 0, isActive: true, isExpired: false, daysRemaining: 9, paymentStatus: 'paid',
    isFromAgencyAllocation: true, autoExtend: true, performance: { views: 10, inquiries: 2, saves: 3 }, createdAt: '2026-01-01', ...over,
  });

  it('loads the history for the listing and shows totals and the timeline', async () => {
    replies['GET /promotions/property/p9/history'] = () => json({ history: [item(), item({ _id: 'h2', tier: 'odd', tierInfo: undefined, price: 7, isActive: false, hasUrgentBadge: false, isFromAgencyAllocation: false, autoExtend: false })], totals: { totalPromotions: 2, totalSpent: 7, totalDaysPromoted: 60, totalViews: 20, totalInquiries: 4 } });
    render(<PromotionHistoryModal isOpen onClose={vi.fn()} propertyId="p9" propertyTitle="Villa" />);
    expect(await screen.findByText('seller:promotionHistory.promotionTimeline')).toBeTruthy();
    expect(screen.getByText('Villa')).toBeTruthy();
    expect(screen.getByText('Premium')).toBeTruthy();
    expect(screen.getByText('odd')).toBeTruthy();
    expect(screen.getByText('seller:promotionHistory.freeLabel')).toBeTruthy();
    // The total spent and the paid entry.
    expect(screen.getAllByText('€7.00')).toHaveLength(2);
    expect(screen.getAllByText('seller:promotionHistory.activeStatus')).toHaveLength(1);
    expect(screen.getAllByText('seller:promotionHistory.agencyBadge')).toHaveLength(1);
    expect(screen.getAllByText('seller:promotionHistory.autoExtendEnabled')).toHaveLength(1);
    expect(screen.getByText('seller:promotionHistory.daysLeft')).toBeTruthy();
  });

  it('says when there is no history', async () => {
    replies['GET /promotions/property/p9/history'] = () => json({});
    render(<PromotionHistoryModal isOpen onClose={vi.fn()} propertyId="p9" propertyTitle="Villa" />);
    expect(await screen.findByText('seller:promotionHistory.noHistoryFound')).toBeTruthy();
    expect(screen.getByText('€0.00')).toBeTruthy();
  });

  it('shows the error and tries again', async () => {
    replies['GET /promotions/property/p9/history'] = () => json({ message: 'Boom' }, 500);
    render(<PromotionHistoryModal isOpen onClose={vi.fn()} propertyId="p9" propertyTitle="Villa" />);
    expect(await screen.findByText('Boom')).toBeTruthy();
    replies['GET /promotions/property/p9/history'] = () => json({ history: [], totals: { totalPromotions: 0, totalSpent: 0, totalDaysPromoted: 0, totalViews: 0, totalInquiries: 0 } });
    fireEvent.click(screen.getByRole('button', { name: 'common:retry' }));
    expect(await screen.findByText('seller:promotionHistory.noHistoryFound')).toBeTruthy();
    expect(sent('GET', '/promotions/property/p9/history')).toHaveLength(2);
  });

  it('closes from the backdrop and loads nothing while closed', () => {
    const onClose = vi.fn();
    const { container, rerender } = render(<PromotionHistoryModal isOpen={false} onClose={onClose} propertyId="p9" propertyTitle="Villa" />);
    expect(container.innerHTML).toBe('');
    expect(calls).toHaveLength(0);
    rerender(<PromotionHistoryModal isOpen onClose={onClose} propertyId="p9" propertyTitle="Villa" />);
    fireEvent.click(container.querySelector('.backdrop-blur-sm') as Element);
    expect(onClose).toHaveBeenCalled();
  });
});
