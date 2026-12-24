/**
 * Characterization of the admin views that fetched on their own before B8h:
 * the header counters (AdminLayout), the dashboard figures and pending
 * licences (AnalyticsDashboard) and the interaction heatmap. The network is
 * stubbed at `fetch`, so the tests hold whichever client sends the requests.
 * The test i18n renders keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render as rtlRender, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Harness (B8h): the views read through queries now, so they render in a fresh client.
const render = (ui: React.ReactElement) =>
  rtlRender(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);

const h = vi.hoisted(() => ({
  state: {} as Record<string, unknown>,
  navigate: vi.fn(),
  header: { props: {} as Record<string, unknown> },
  sidebar: { props: {} as Record<string, unknown> },
}));

vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => ({ state: h.state, dispatch: vi.fn() }) }));
vi.mock('@/src/app/router/navigation', () => ({ navigate: h.navigate }));
vi.mock('@/src/infrastructure/api/tokenService', async (orig) => {
  const real = await orig<{ tokenService: object }>();
  return { ...real, tokenService: { ...real.tokenService, getAccessToken: () => 'tok' } };
});
vi.mock('../presentation/components/AdminHeader', () => ({
  default: (props: Record<string, unknown>) => {
    h.header.props = props;
    return <button onClick={props.onBackToSite as () => void}>back to site</button>;
  },
}));
vi.mock('../presentation/components/AdminSidebar', () => ({
  default: (props: Record<string, unknown>) => { h.sidebar.props = props; return null; },
}));
vi.mock('@/src/shared/components/avatar/UserAvatar', () => ({ default: () => null }));

import AdminLayout from '../presentation/components/AdminLayout';
import AnalyticsDashboard from '../presentation/components/AnalyticsDashboard';
import InteractionHeatmap from '../presentation/components/InteractionHeatmap';

type Reply = { status?: number; body?: unknown };
let replies: Record<string, Reply> = {};
const calls: { path: string; auth: string | null }[] = [];

const authOf = (init?: RequestInit): string | null => {
  const headers = init?.headers;
  if (!headers) return null;
  if (headers instanceof Headers) return headers.get('Authorization');
  return (headers as Record<string, string>).Authorization ?? null;
};

const overview = {
  totalUsers: 1234, totalAgents: 56, totalAgencies: 7, totalProperties: 890,
  activeDiscountCodes: 3, totalInquiries: 40, newInquiries: 2, unverifiedUsers: 1,
};

beforeEach(() => {
  h.state = { isAuthenticated: true, isAuthenticating: false, currentUser: { id: 'a1', name: 'Ada', role: 'admin' } };
  h.navigate.mockReset();
  h.header.props = {};
  h.sidebar.props = {};
  calls.length = 0;
  replies = {
    '/admin/stats': { body: { overview } },
    '/admin/users?role=agent&licenseVerified=false&limit=10&sortBy=createdAt&order=desc': {
      body: { users: [{ _id: 'u9', name: 'Besa Agent', email: 'besa@example.com', createdAt: '2026-12-01T00:00:00.000Z' }] },
    },
  };
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '') + url.search;
    calls.push({ path, auth: authOf(init) });
    const reply = replies[path] ?? { status: 404, body: { message: 'not found' } };
    const status = reply.status ?? 200;
    return new Response(JSON.stringify(reply.body ?? {}), { status, headers: { 'Content-Type': 'application/json' } });
  }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const paths = () => calls.map((c) => c.path);

describe('admin header counters (AdminLayout)', () => {
  it('loads the stats for an admin with the token, and hands them to the header and sidebar', async () => {
    render(<AdminLayout activeSection="dashboard" onSectionChange={vi.fn()}><p>page</p></AdminLayout>);
    await waitFor(() => expect(h.header.props.isLoadingStats).toBe(false));
    expect(calls).toEqual([{ path: '/admin/stats', auth: 'Bearer tok' }]);
    expect(h.header.props.stats).toEqual(overview);
    expect(h.sidebar.props.stats).toEqual(overview);
    expect(h.header.props.userName).toBe('Ada');
    expect(h.header.props.userRole).toBe('admin');
    expect(screen.getByText('page')).toBeInTheDocument();
  });

  it('asks again every 30 seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<AdminLayout activeSection="dashboard" onSectionChange={vi.fn()}><p>page</p></AdminLayout>);
    await waitFor(() => expect(paths()).toEqual(['/admin/stats']));
    await act(async () => { vi.advanceTimersByTime(30000); });
    await waitFor(() => expect(paths()).toEqual(['/admin/stats', '/admin/stats']));
  });

  it('does not ask for a super admin (only the admin role), and shows no figures', () => {
    h.state = { ...h.state, currentUser: { id: 's1', name: 'Sue', role: 'super_admin' } };
    render(<AdminLayout activeSection="dashboard" onSectionChange={vi.fn()}><p>page</p></AdminLayout>);
    expect(calls).toEqual([]);
    expect(h.header.props.isLoadingStats).toBe(false);
    expect(h.header.props.stats).toBeUndefined();
    expect(h.header.props.userRole).toBe('super_admin');
  });

  it('keeps the placeholders while the session is being restored', () => {
    h.state = { isAuthenticated: false, isAuthenticating: true, currentUser: null };
    render(<AdminLayout activeSection="dashboard" onSectionChange={vi.fn()}><p>page</p></AdminLayout>);
    expect(calls).toEqual([]);
    expect(h.header.props.isLoadingStats).toBe(true);
    expect(h.header.props.userName).toBe('Admin');
  });

  it('shows no figures when the request fails', async () => {
    replies['/admin/stats'] = { status: 500, body: { message: 'down' } };
    render(<AdminLayout activeSection="dashboard" onSectionChange={vi.fn()}><p>page</p></AdminLayout>);
    await waitFor(() => expect(h.header.props.isLoadingStats).toBe(false));
    expect(h.header.props.stats).toBeUndefined();
  });

  it('goes back to the search page', () => {
    render(<AdminLayout activeSection="dashboard" onSectionChange={vi.fn()}><p>page</p></AdminLayout>);
    fireEvent.click(screen.getByText('back to site'));
    expect(h.navigate).toHaveBeenCalledWith('/search');
  });
});

describe('dashboard figures (AnalyticsDashboard)', () => {
  it('loads the stats and the newest unverified agents', async () => {
    render(<AnalyticsDashboard />);
    expect(await screen.findByText('Besa Agent')).toBeInTheDocument();
    expect(calls.map((c) => c.auth)).toEqual(['Bearer tok', 'Bearer tok']);
    expect(paths().sort()).toEqual([
      '/admin/stats',
      '/admin/users?role=agent&licenseVerified=false&limit=10&sortBy=createdAt&order=desc',
    ]);
    expect(screen.getAllByText('1,234').length).toBeGreaterThan(0);
  });

  it('refreshes only the stats every 30 seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<AnalyticsDashboard />);
    await screen.findByText('Besa Agent');
    await act(async () => { vi.advanceTimersByTime(30000); });
    await waitFor(() => expect(paths().filter((p) => p === '/admin/stats')).toHaveLength(2));
    expect(paths().filter((p) => p.startsWith('/admin/users'))).toHaveLength(1);
  });

  it('says so when the stats cannot be loaded', async () => {
    replies['/admin/stats'] = { status: 500 };
    render(<AnalyticsDashboard />);
    expect(await screen.findByText('admin:ui.analyticsDashboard.failedToLoadStatistics')).toBeInTheDocument();
  });

  it('says so when the pending licences cannot be loaded, and still shows the figures', async () => {
    replies['/admin/users?role=agent&licenseVerified=false&limit=10&sortBy=createdAt&order=desc'] = { status: 500 };
    render(<AnalyticsDashboard />);
    expect(await screen.findByText('analyticsDashboard.failedToLoadLicenses')).toBeInTheDocument();
    expect(screen.getAllByText('1,234').length).toBeGreaterThan(0);
  });
});

describe('interaction heatmap', () => {
  const heatmap = {
    pageViews: [{ path: '/search', views: 321, uniqueVisitors: 100 }],
    buttonClicks: [], userFlows: [], deviceBreakdown: {},
    subscriptionFunnel: { pricingPageViews: 9, subscribeButtonClicks: 4, modalOpened: 3, checkoutStarted: 2, completed: 1 },
    dateRange: 'week',
  };

  it('loads the week first, then the range picked', async () => {
    replies['/analytics/heatmap?dateRange=week'] = { body: heatmap };
    replies['/analytics/heatmap?dateRange=today'] = { body: { ...heatmap, pageViews: [{ path: '/today', views: 5, uniqueVisitors: 2 }] } };
    render(<InteractionHeatmap />);
    expect(await screen.findByText('/search')).toBeInTheDocument();
    expect(calls).toEqual([{ path: '/analytics/heatmap?dateRange=week', auth: 'Bearer tok' }]);
    const today = screen.getAllByRole('button').find((b) => /today/i.test(b.textContent || ''));
    fireEvent.click(today as HTMLElement);
    expect(await screen.findByText('/today')).toBeInTheDocument();
    expect(paths()).toEqual(['/analytics/heatmap?dateRange=week', '/analytics/heatmap?dateRange=today']);
  });

  it('says so when it cannot be loaded', async () => {
    replies['/analytics/heatmap?dateRange=week'] = { status: 500 };
    render(<InteractionHeatmap />);
    expect(await screen.findByText('admin:errors.failedToLoadAnalytics')).toBeInTheDocument();
  });
});
