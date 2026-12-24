/**
 * Characterization tests for the agency page, written before the P3-B5 split
 * and kept unchanged after it: which controls each role sees, and the requests
 * the page and its actions send. The gating is pinned as it is, including that
 * only the owner sees "remove agent" although the handler allows any admin.
 * The network is stubbed at `fetch`.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import AgencyDetailPage from '@/src/features/agencies/AgencyDetailPage.page';

type TestUser = { id: string; role: string; agencyId?: string; subscription?: { tier: string; status: string } };

const h = vi.hoisted(() => ({
  user: null as null | TestUser,
  dispatch: vi.fn(),
  confirm: vi.fn(async () => true),
}));
vi.mock('@/src/app/providers/AppContext', () => ({
  useAppContext: () => ({ state: { currentUser: h.user, isAuthenticated: !!h.user }, dispatch: h.dispatch }),
}));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: vi.fn(), goBack: vi.fn() }));
vi.mock('@/src/infrastructure/realtime/socketService', () => ({ socketService: { onAgencyUpdate: () => () => undefined } }));
vi.mock('@/src/features/analytics/presentation/hooks/useTrackView', () => ({ useTrackView: () => undefined }));
vi.mock('@/src/features/notifications', async (orig) => ({ ...(await orig<object>()), NotificationCenter: () => null }));
vi.mock('@/src/shared/components/seo', async (orig) => ({ ...(await orig<object>()), SEO: () => null, Breadcrumbs: () => null }));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm: h.confirm }) }));
vi.mock('@/src/shared/hooks/useNotification', () => ({
  useNotification: () => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() }),
}));
vi.mock('@/src/shared/components/layout/Footer', () => ({ default: () => null }));
vi.mock('react-leaflet', () => ({
  MapContainer: () => null, TileLayer: () => null, Marker: () => null, Popup: () => null, useMap: () => ({}),
}));

const AGENCY = {
  _id: 'ag1', id: 'ag1', name: 'Drita Homes', slug: 'drita-homes', city: 'Prishtina', country: 'Kosovo',
  ownerId: 'owner1', admins: ['admin1'], totalAgents: 3, invitationCode: 'AGY-ABC123-DEF456',
  promotionCoupons: { monthly: 5, available: 3, used: 2 },
  agentCoupons: { available: 1, used: 0, coupons: [{ code: 'DRH-12345678', status: 'available' }] },
  agents: [
    { _id: 'owner1', id: 'owner1', userId: 'owner1', name: 'Olsi Owner' },
    { _id: 'admin1', id: 'admin1', userId: 'admin1', name: 'Ana Admin' },
    { _id: 'member1', id: 'member1', userId: 'member1', name: 'Mira Member' },
  ],
};

const OWNER: TestUser = { id: 'owner1', role: 'agent', agencyId: 'ag1' };
const ADMIN: TestUser = { id: 'admin1', role: 'agent', agencyId: 'ag1' };
const MEMBER: TestUser = { id: 'member1', role: 'agent', agencyId: 'ag1' };
const FREE_AGENT: TestUser = { id: 'agent9', role: 'agent' };
const BUYER: TestUser = { id: 'buyer1', role: 'buyer' };
const PLATFORM_ADMIN: TestUser = { id: 'pa1', role: 'admin' };

type Sent = { method: string; path: string; body: unknown };
let sent: Sent[] = [];
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });

beforeEach(() => {
  sent = [];
  h.user = null;
  h.dispatch.mockReset();
  h.confirm.mockClear();
  vi.spyOn(tokenService, 'getAccessToken').mockImplementation(() => (h.user ? 'test-token' : null));
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
    const raw = init?.body;
    sent.push({ method, path, body: typeof raw === 'string' ? JSON.parse(raw) : raw ?? null });
    if (method === 'GET' && path === '/agencies/ag1') return json({ agency: AGENCY, properties: [] });
    if (path === '/agencies/ag1/coupons') return json({ promotionCoupons: { monthly: 5, available: 3, used: 2, codes: [] } });
    if (path === '/agents/leave-agency') return json({ success: true, message: 'left' });
    return json({ success: true, achievements: [], data: [] });
  }));
  // Leaving reloads the site; jsdom cannot navigate.
  vi.spyOn(window, 'location', 'get').mockReturnValue({ ...window.location, href: '' } as Location);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const renderAs = async (user: TestUser | null) => {
  h.user = user;
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><AgencyDetailPage agency={AGENCY as never} /></MemoryRouter>
    </QueryClientProvider>,
  );
  // The member list arrives with the agency request.
  await screen.findAllByText('Mira Member');
};

const has = (key: string) => screen.queryAllByText(key, { exact: false }).length > 0;
const asked = (method: string, path: string) => sent.some(r => r.method === method && r.path === path);

/** The controls the matrix checks, by translation key. */
const CONTROLS = {
  customize: 'banner.customize',
  adminStats: 'adminStats.title',
  promotionCoupons: 'coupons.promotionTitle',
  agentCodes: 'coupons.agentCodesTitle',
  invitationCode: 'invitationCode.title',
  editAgency: 'actions.editAgency',
  joinRequests: 'actions.manageJoinRequests',
  dashboard: 'actions.goToDashboard',
  requestToJoin: 'actions.requestToJoin',
  proRequired: 'actions.proRequiredForInviteCode',
  featured: 'agencyDetails:featuredSubscription.title',
  makeAdmin: 'agencyDetails:teamMembers.makeAdmin',
  removeAdmin: 'agencyDetails:teamMembers.removeAdmin',
  removeAgent: 'agencyDetails:teamMembers.remove',
  leave: 'agencyDetails:teamMembers.leaveAgency',
} as const;
type Control = keyof typeof CONTROLS;

const visible = () => (Object.keys(CONTROLS) as Control[]).filter(c => {
  // `remove` is also the prefix of `removeAdmin`: match it exactly.
  if (c === 'removeAgent') return screen.queryAllByText(CONTROLS.removeAgent).length > 0;
  return has(CONTROLS[c]);
}).sort();

describe('agency page: what each role sees', () => {
  it('visitor: nothing to manage, no coupon request', async () => {
    await renderAs(null);
    expect(visible()).toEqual([]);
    expect(asked('GET', '/agencies/ag1')).toBe(true);
    expect(asked('GET', '/agencies/ag1/coupons')).toBe(false);
  });

  it('signed-in buyer: the same as a visitor', async () => {
    await renderAs(BUYER);
    expect(visible()).toEqual([]);
    expect(asked('GET', '/agencies/ag1/coupons')).toBe(false);
  });

  it('agent in no agency: request to join, with the Pro note', async () => {
    await renderAs(FREE_AGENT);
    expect(visible()).toEqual(['proRequired', 'requestToJoin']);
  });

  it('agent with Pro in no agency: request to join, no note', async () => {
    await renderAs({ ...FREE_AGENT, subscription: { tier: 'pro', status: 'active' } });
    expect(visible()).toEqual(['requestToJoin']);
  });

  it('member: promotion coupons, the dashboard and leaving', async () => {
    await renderAs(MEMBER);
    await waitFor(() => expect(asked('GET', '/agencies/ag1/coupons')).toBe(true));
    expect(visible()).toEqual(['dashboard', 'leave', 'promotionCoupons']);
  });

  it('agency admin: manages the agency, not its members', async () => {
    await renderAs(ADMIN);
    await waitFor(() => expect(asked('GET', '/agencies/ag1/coupons')).toBe(true));
    expect(visible()).toEqual([
      'adminStats', 'agentCodes', 'customize', 'dashboard', 'editAgency', 'invitationCode', 'joinRequests', 'leave', 'promotionCoupons',
    ]);
  });

  it('owner: everything an admin has, the featured plan, and member management', async () => {
    await renderAs(OWNER);
    await waitFor(() => expect(asked('GET', '/agencies/ag1/coupons')).toBe(true));
    expect(visible()).toEqual([
      'adminStats', 'agentCodes', 'customize', 'dashboard', 'editAgency', 'featured', 'invitationCode', 'joinRequests',
      'makeAdmin', 'promotionCoupons', 'removeAdmin', 'removeAgent',
    ]);
  });

  it('platform admin: stats, codes and coupons, no editing', async () => {
    await renderAs(PLATFORM_ADMIN);
    await waitFor(() => expect(asked('GET', '/agencies/ag1/coupons')).toBe(true));
    expect(visible()).toEqual(['adminStats', 'agentCodes', 'invitationCode', 'promotionCoupons']);
  });
});

describe('agency page: member actions', () => {
  it('the owner makes a member admin', async () => {
    await renderAs(OWNER);
    fireEvent.click(screen.getByText(CONTROLS.makeAdmin));
    await waitFor(() => expect(asked('POST', '/agencies/ag1/admins')).toBe(true));
    expect(sent.find(r => r.path === '/agencies/ag1/admins')?.body).toEqual({ userId: 'member1' });
  });

  it('the owner removes an admin\'s rights', async () => {
    await renderAs(OWNER);
    fireEvent.click(screen.getByText(CONTROLS.removeAdmin));
    await waitFor(() => expect(asked('DELETE', '/agencies/ag1/admins/admin1')).toBe(true));
  });

  it('the owner removes the first member after confirming', async () => {
    await renderAs(OWNER);
    fireEvent.click(screen.getAllByText(CONTROLS.removeAgent)[0]);
    await waitFor(() => expect(sent.some(r => r.method === 'DELETE' && /^\/agencies\/ag1\/agents\/(admin1|member1)$/.test(r.path))).toBe(true));
    expect(h.confirm).toHaveBeenCalledTimes(1);
  });

  it('a member leaves and the session drops the agency', async () => {
    await renderAs(MEMBER);
    fireEvent.click(screen.getByText(CONTROLS.leave));
    await waitFor(() => expect(asked('POST', '/agents/leave-agency')).toBe(true));
    await waitFor(() => expect(h.dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'UPDATE_USER' })));
  });

  it('nothing is sent when the confirmation is declined', async () => {
    h.confirm.mockResolvedValueOnce(false);
    await renderAs(MEMBER);
    fireEvent.click(screen.getByText(CONTROLS.leave));
    await waitFor(() => expect(h.confirm).toHaveBeenCalled());
    expect(asked('POST', '/agents/leave-agency')).toBe(false);
  });

  it('request to join opens the invitation code dialog', async () => {
    await renderAs(FREE_AGENT);
    fireEvent.click(screen.getByText(CONTROLS.requestToJoin));
    expect(await screen.findByRole('dialog')).toBeTruthy();
  });
});
