/**
 * Characterization tests for the analytics dashboard and view tracking,
 * written before the P3-B8a split and kept unchanged after it: what is asked
 * for, what each plan sees, the period switch, the CSV download, errors and
 * retry, and where the clicks lead. The network is stubbed at `fetch`.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { API_URL } from '@/src/infrastructure/api/config';
import { paths } from '@/src/app/router/paths';
import AnalyticsPage from '@/src/features/analytics/AnalyticsPage.page';
import { useTrackView } from '@/src/features/analytics';
// The app-wide windows moved from AppContext into src/app/store/dialogsStore (AppContext
// split, step 5): their changes are recorded into the dispatch mock as the old actions.
import { resetDialogs } from '@/src/app/store/dialogsStore';
import { recordDialogActions } from '@/src/app/store/tests/recordDialogActions';

const h = vi.hoisted(() => ({
  user: { id: 'u1', name: 'Ana', role: 'agent' } as Record<string, unknown> | null,
  dispatch: vi.fn(),
  navigate: vi.fn(),
  goBack: vi.fn(),
}));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: h.user, isAuthenticated: !!h.user }, dispatch: h.dispatch }),
}));
vi.mock('@/src/app/router/navigation', () => ({
  navigate: (...a: unknown[]) => h.navigate(...a),
  goBack: (...a: unknown[]) => h.goBack(...a),
  localizePath: (p: string) => p,
}));

const SUB_FREE = { tier: 'free', isPremium: false, canAccessDetailedStats: false, canAccessReports: false, canAccessInsights: false };
const SUB_PRO = { ...SUB_FREE, tier: 'pro', isPremium: true, canAccessDetailedStats: true, canAccessReports: true, canAccessInsights: true };
const prop = (id: string, title: string, views: number) => ({
  id, title, status: 'active', isPromoted: false, price: 100_000, monthlyViews: views, monthlyUniqueViews: views, totalViews: views * 3,
});
const dashboardFor = (sub: typeof SUB_FREE) => ({
  overview: {
    totalProperties: 3, activeProperties: 2, promotedProperties: 1, totalAllTimeViews: 900, todayViews: 12,
    monthlyViews: 340, monthlyUniqueViews: 200, weeklyViews: 80, avgViewsPerProperty: 113, monthlyChange: 10, weeklyChange: -5,
  },
  properties: [prop('p1', 'Sea flat', 200), prop('p2', 'Hill house', 100)],
  topPerformers: [prop('p1', 'Sea flat', 200)],
  needsAttention: [prop('p3', 'Old barn', 2)],
  insights: [{ type: 'tip', icon: 'bulb', title: 'Add photos', message: 'More photos, more views', priority: 'info', propertyId: 'p3' }],
  recentActivity: [],
  deviceBreakdown: sub.isPremium ? { desktop: 60, mobile: 30, tablet: 10 } : null,
  trafficSources: sub.isPremium ? { direct: 50, search: 30, social: 10, email: 5, other: 5 } : null,
  weeklyViewsData: sub.isPremium ? [1, 2, 3, 4, 5, 6, 7] : null,
  hourlyDistribution: null,
  subscriptionInfo: sub,
  isLimited: !sub.isPremium,
});
const propertiesStats = (period: string, sub: typeof SUB_FREE, rows = [
  { propertyId: 'p1', title: 'Sea flat', totalViews: 600, periodViews: 200 },
  { propertyId: 'p2', title: 'Hill house', totalViews: 300, periodViews: 100 },
]) => ({
  period, totalProperties: rows.length, totalViews: 900, uniqueViews: 500, propertiesStats: rows, subscriptionInfo: sub, isLimited: !sub.isPremium,
});

type Sent = { method: string; path: string; search: string };
let sent: Sent[] = [];
let sub = SUB_FREE;
let dashboardStatus = 200;
let rows: ReturnType<typeof propertiesStats>['propertiesStats'] | undefined;
let listings: unknown[] = [];
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  sent = [];
  sub = SUB_FREE;
  dashboardStatus = 200;
  rows = undefined;
  listings = [];
  h.user = { id: 'u1', name: 'Ana', role: 'agent' };
  h.dispatch.mockReset();
  h.navigate.mockReset();
  vi.spyOn(tokenService, 'getAccessToken').mockReturnValue('test-token');
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    sent.push({ method: (init?.method ?? 'GET').toUpperCase(), path, search: url.search });
    if (path === '/view-stats/dashboard') return dashboardStatus === 200 ? json(dashboardFor(sub)) : json({ message: 'boom' }, dashboardStatus);
    if (path === '/view-stats/my-properties') return json(propertiesStats(url.searchParams.get('period') ?? '', sub, rows));
    if (path === '/view-stats/report') return new Response('a,b\n1,2', { status: 200, headers: { 'content-type': 'text/csv' } });
    if (path === '/properties/my/listings') return json({ properties: listings });
    if (path === '/view-stats/track') return json({ success: true, isUnique: true, viewId: 'v9' });
    return json({});
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });
const renderPage = () => render(<QueryClientProvider client={client()}><AnalyticsPage /></QueryClientProvider>);
const asked = (method: string, path: string, search?: string) =>
  sent.filter(r => r.method === method && r.path === path && (search === undefined || r.search === search)).length;
/** The two icon-only buttons in the header: back (first) and, for Pro, the CSV download. */
const iconButtons = () => screen.getAllByRole('button').filter(b => !b.textContent?.trim() && b.querySelector('svg'));
const downloadButton = () => iconButtons()[1];

describe('signed out', () => {
  // Pinned as is: the stats requests are sent before the page checks for a user.
  it('asks to sign in and opens the sign-in dialog (the stats are still asked for)', async () => {
    h.user = null;
    renderPage();
    fireEvent.click(screen.getByRole('button', { name: 'analytics:signIn' }));
    expect(screen.getByText('analytics:signInRequired')).toBeInTheDocument();
    expect(h.dispatch).toHaveBeenCalledWith({ type: 'TOGGLE_AUTH_MODAL', payload: { isOpen: true } });
    await waitFor(() => expect(sent.filter(r => r.path.startsWith('/view-stats'))).toHaveLength(2));
    expect(asked('GET', '/properties/my/listings')).toBe(0);
  });
});

describe('free plan', () => {
  it('loads the overview, the 30-day listing stats and the listings, and offers the upgrade', async () => {
    renderPage();
    expect(await screen.findAllByText('Sea flat')).not.toHaveLength(0);
    expect(asked('GET', '/view-stats/dashboard')).toBe(1);
    expect(asked('GET', '/view-stats/my-properties', '?period=30d')).toBe(1);
    expect(asked('GET', '/properties/my/listings')).toBe(1);
    expect(screen.getByText('Hill house')).toBeInTheDocument();
    expect(screen.getByText('analytics:premium.freePlan')).toBeInTheDocument();
    expect(screen.queryByText('analytics:sidebar.devices')).toBeNull();
    expect(screen.queryByText('analytics:insights.title')).toBeNull();
    expect(downloadButton()).toBeUndefined();
    expect(screen.getByText('analytics:sidebar.topPerformers')).toBeInTheDocument();
    expect(screen.getByText('Old barn')).toBeInTheDocument();
  });

  it('asks again for the chosen period', async () => {
    renderPage();
    await screen.findAllByText('Sea flat');
    fireEvent.click(screen.getByRole('button', { name: 'analytics:periods.7d' }));
    await waitFor(() => expect(asked('GET', '/view-stats/my-properties', '?period=7d')).toBe(1));
    fireEvent.click(screen.getByRole('button', { name: 'analytics:periods.90d' }));
    await waitFor(() => expect(asked('GET', '/view-stats/my-properties', '?period=90d')).toBe(1));
    expect(asked('GET', '/view-stats/dashboard')).toBe(1);
  });

  it('goes back, opens a listing and one needing attention', async () => {
    renderPage();
    await screen.findByText('Hill house');
    fireEvent.click(iconButtons()[0]);
    expect(h.goBack).toHaveBeenCalledWith(paths.home());
    fireEvent.click(screen.getByText('Hill house'));
    expect(h.navigate).toHaveBeenLastCalledWith(paths.property('p2'));
    fireEvent.click(screen.getByText('Old barn'));
    expect(h.navigate).toHaveBeenLastCalledWith(paths.property('p3'));
  });

  it('offers to add a listing when there is none', async () => {
    rows = [];
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'analytics:properties.addProperty' }));
    expect(h.navigate).toHaveBeenCalledTimes(1);
    expect(String(h.navigate.mock.calls[0][0])).toContain('create');
  });

  it('shows the rental portfolio only when a listing is for rent', async () => {
    const { unmount } = renderPage();
    await screen.findByText('Hill house');
    const without = document.body.textContent ?? '';
    unmount();
    listings = [{ id: 'r1', _id: 'r1', title: 'Rent flat', listingType: 'rent', price: 500, status: 'active' }];
    renderPage();
    await screen.findByText('Hill house');
    await waitFor(() => expect((document.body.textContent ?? '').length).toBeGreaterThan(without.length));
  });
});

describe('pro plan', () => {
  it('shows insights, devices and traffic, and downloads the CSV report', async () => {
    sub = SUB_PRO;
    renderPage();
    expect(await screen.findByText('analytics:insights.title')).toBeInTheDocument();
    expect(screen.getByText('Add photos')).toBeInTheDocument();
    expect(screen.getByText('analytics:sidebar.devices')).toBeInTheDocument();
    expect(screen.getByText('analytics:sidebar.traffic')).toBeInTheDocument();
    expect(screen.getByText('analytics:premium.proActive')).toBeInTheDocument();
    const createUrl = vi.fn(() => 'blob:x');
    const revoke = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: createUrl, revokeObjectURL: revoke }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    fireEvent.click(downloadButton()!);
    await waitFor(() => expect(asked('GET', '/view-stats/report', '?period=30d&format=csv')).toBe(1));
    await waitFor(() => expect(click).toHaveBeenCalled());
    expect(revoke).toHaveBeenCalledWith('blob:x');
  });
});

describe('errors', () => {
  it('says what went wrong and retries both requests', { timeout: 15_000 }, async () => {
    dashboardStatus = 500;
    renderPage();
    // The overview hook retries twice (1 s, then 2 s) before it gives up.
    expect(await screen.findByText(/Error loading data|analytics:errors\.title/, {}, { timeout: 6000 })).toBeInTheDocument();
    expect(screen.getByText(/analytics:errors\./, { selector: 'p.text-red-600' })).toBeInTheDocument();
    const before = asked('GET', '/view-stats/dashboard');
    fireEvent.click(screen.getByRole('button', { name: 'analytics:errors.retry' }));
    await waitFor(() => expect(asked('GET', '/view-stats/dashboard')).toBe(before + 1));
    expect(asked('GET', '/view-stats/my-properties', '?period=30d')).toBeGreaterThanOrEqual(2);
  });
});

describe('useTrackView', () => {
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client()}>{children}</QueryClientProvider>;

  it('records one view, then sends the time spent when the page closes', async () => {
    const beacon = vi.fn((_url: string, _data?: BodyInit) => true);
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    const { unmount } = renderHook(() => useTrackView({ entityType: 'property', entityId: 'p1' }), { wrapper });
    await waitFor(() => expect(asked('POST', '/view-stats/track')).toBe(1));
    await new Promise(r => setTimeout(r, 0));
    unmount();
    expect(beacon).toHaveBeenCalledTimes(1);
    expect(beacon.mock.calls[0][0]).toBe(`${API_URL}/view-stats/v9/duration`);
  });

  it('records nothing without an id or when switched off', async () => {
    renderHook(() => useTrackView({ entityType: 'agent', entityId: undefined }), { wrapper });
    renderHook(() => useTrackView({ entityType: 'agency', entityId: 'a1', enabled: false }), { wrapper });
    await new Promise(r => setTimeout(r, 20));
    expect(asked('POST', '/view-stats/track')).toBe(0);
  });
});

beforeEach(() => {
  resetDialogs();
  recordDialogActions(h.dispatch);
});
