/**
 * Characterization tests for the agency dashboard shell, written before the
 * P3-B5 move and kept unchanged after it: who gets in, the section the URL
 * names, the requests the shell starts with, and the agents badge (pending
 * join requests when there are any, otherwise the number of agents).
 * The sections themselves are stubbed; the network is stubbed at `fetch`.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import AgencyDashboardPage from '@/src/features/agency-dashboard/AgencyDashboardPage.page';

type TestUser = { id: string; role: string; agencyId?: string };
const h = vi.hoisted(() => ({ user: null as null | TestUser, navigate: vi.fn() }));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: h.user, isAuthenticated: !!h.user }, dispatch: vi.fn() }),
}));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: h.navigate, goBack: vi.fn() }));
vi.mock('@/src/infrastructure/realtime/socketService', () => ({ socketService: { onAgencyUpdate: () => () => undefined } }));

const { section } = vi.hoisted(() => ({
  section: (name: string) => ({ default: () => `section:${name}` }),
}));
vi.mock('@/src/features/agency-dashboard/presentation/components/overview/OverviewSection', () => section('overview'));
vi.mock('@/src/features/agency-dashboard/presentation/components/agents/AgentManagementSection', () => section('agents'));
vi.mock('@/src/features/agency-dashboard/presentation/components/properties/PropertyManagementSection', () => section('properties'));
vi.mock('@/src/features/agency-dashboard/presentation/components/leads/LeadsInquiriesSection', () => section('leads'));
vi.mock('@/src/features/agency-dashboard/presentation/components/analytics/AnalyticsReportsSection', () => section('analytics'));
vi.mock('@/src/features/agency-dashboard/presentation/components/financial/FinancialBillingSection', () => section('financial'));
vi.mock('@/src/features/agency-dashboard/presentation/components/profile/AgencyProfileSection', () => section('profile'));
vi.mock('@/src/features/agency-dashboard/presentation/components/team/TeamCommunicationSection', () => section('team'));

let joinRequests: { status: string }[] = [];
let sent: string[] = [];
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  sent = [];
  joinRequests = [];
  h.user = null;
  h.navigate.mockReset();
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    sent.push(path);
    if (path === '/agency-dashboard/ag1/overview') return json({ totalAgents: 7, inquiriesThisMonth: 0, activeListings: 3, canManage: true });
    if (path === '/agency-join-requests/agency/ag1') return json({ joinRequests });
    return json({});
  }));
});
afterEach(() => vi.unstubAllGlobals());

const renderAt = (user: TestUser | null, url = '/agency-dashboard') => {
  h.user = user;
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/agency-dashboard" element={<AgencyDashboardPage />} />
          <Route path="/agency-dashboard/:section" element={<AgencyDashboardPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const OWNER: TestUser = { id: 'u1', role: 'agent', agencyId: 'ag1' };

describe('agency dashboard: who gets in', () => {
  it('signed out: access denied, nothing loaded', () => {
    renderAt(null);
    expect(screen.getByText('agencyDashboard:errors.pleaseLogin')).toBeTruthy();
    expect(sent).toEqual([]);
  });

  it('an agent without an agency is told so', async () => {
    renderAt({ id: 'u2', role: 'agent' });
    expect(await screen.findByText('agencyDashboard:errors.noAgency')).toBeTruthy();
  });

  it('a buyer with an agency id still needs the agent role', async () => {
    renderAt({ id: 'u3', role: 'buyer', agencyId: 'ag1' });
    expect(await screen.findAllByText('agencyDashboard:errors.accessDenied')).not.toHaveLength(0);
    expect(screen.queryByText(/^section:/)).toBeNull();
  });
});

describe('agency dashboard: sections', () => {
  it('opens on the overview and loads the overview and join requests', async () => {
    renderAt(OWNER);
    expect(await screen.findByText('section:overview')).toBeTruthy();
    await waitFor(() => expect(sent).toEqual(expect.arrayContaining(['/agency-dashboard/ag1/overview', '/agency-join-requests/agency/ag1'])));
  });

  it('shows the section the URL names', async () => {
    renderAt(OWNER, '/agency-dashboard/leads');
    expect(await screen.findByText('section:leads')).toBeTruthy();
  });

  it('an unknown section falls back to the overview', async () => {
    renderAt(OWNER, '/agency-dashboard/nonsense');
    expect(await screen.findByText('section:overview')).toBeTruthy();
  });

  it('picking a section changes the URL', async () => {
    renderAt(OWNER);
    await screen.findByText('section:overview');
    fireEvent.click(screen.getAllByText('agencyDashboard:sidebar.agents')[0]);
    expect(h.navigate).toHaveBeenCalledWith(expect.stringMatching(/\/agency-dashboard\/agents$/));
  });
});

describe('agency dashboard: the agents badge', () => {
  const agentsItem = () => screen.getAllByText('agencyDashboard:sidebar.agents')[0].closest('button')!;

  it('counts pending join requests when there are any', async () => {
    joinRequests = [{ status: 'pending' }, { status: 'pending' }, { status: 'approved' }];
    renderAt(OWNER);
    await waitFor(() => expect(within(agentsItem()).queryByText('2')).not.toBeNull());
  });

  it('otherwise shows the number of agents', async () => {
    joinRequests = [{ status: 'approved' }];
    renderAt(OWNER);
    await waitFor(() => expect(within(agentsItem()).queryByText('7')).not.toBeNull());
  });
});
