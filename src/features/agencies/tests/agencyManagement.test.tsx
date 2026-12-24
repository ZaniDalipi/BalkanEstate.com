/**
 * The "Current agency" section of an agent's account: its pending requests,
 * joining with an invitation code, redeeming an agency coupon and leaving.
 * The network is stubbed at `fetch`; translations return their keys.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { tokenService } from '@/src/infrastructure/api/tokenService';
import { AgencyManagementSection } from '@/src/features/agencies';
import type { User } from '@/src/shared/types/models';

const h = vi.hoisted(() => ({ dispatch: vi.fn(), confirm: vi.fn(async () => true), success: vi.fn(async () => undefined) }));
vi.mock('@/src/app/providers/AppContext', () => ({ useAppContext: () => ({ state: {}, dispatch: h.dispatch }) }));
vi.mock('@/src/app/router/navigation', async (orig) => ({ ...(await orig<object>()), navigate: vi.fn() }));
vi.mock('@/src/shared/hooks/useConfirmation', () => ({ useConfirmation: () => ({ confirm: h.confirm }) }));
vi.mock('@/src/shared/hooks/useNotification', () => ({ useNotification: () => ({ success: h.success, error: vi.fn() }) }));

type Reply = { status?: number; body: unknown };
let replies: Record<string, Reply> = {};
let sent: { method: string; path: string; body: unknown }[] = [];

beforeEach(() => {
  sent = [];
  replies = {
    'GET /agency-join-requests/my-requests': { body: { joinRequests: [
      { _id: 'r1', status: 'pending', agencyId: { _id: 'ag1', name: 'Drita Homes' }, requestedAt: '2026-11-01T00:00:00Z' },
      { _id: 'r2', status: 'rejected', agencyId: { _id: 'ag2', name: 'Old Agency' } },
    ] } },
    'GET /agencies': { body: { agencies: [{ _id: 'ag1', name: 'Drita Homes', city: 'Prishtina' }] } },
  };
  h.dispatch.mockReset();
  h.success.mockClear();
  vi.spyOn(tokenService, 'getAccessToken').mockReturnValue('test-token');
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input), 'http://localhost');
    const path = url.pathname.replace(/^\/api/, '');
    const method = (init?.method ?? 'GET').toUpperCase();
    const raw = init?.body;
    sent.push({ method, path, body: typeof raw === 'string' ? JSON.parse(raw) : null });
    const reply = replies[`${method} ${path}`] ?? { body: { success: true } };
    return new Response(JSON.stringify(reply.body), { status: reply.status ?? 200, headers: { 'content-type': 'application/json' } });
  }));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const AGENT = { id: 'u1', role: 'agent', agencyName: 'Independent Agent' } as User;

const renderSection = (user: User = AGENT, onAgencyChange = vi.fn()) => {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AgencyManagementSection currentUser={user} onAgencyChange={onAgencyChange} />
    </QueryClientProvider>,
  );
  return onAgencyChange;
};

describe('agency management section', () => {
  it('shows the agent\'s pending join requests only', async () => {
    renderSection();
    expect(await screen.findByText('Drita Homes')).toBeTruthy();
    expect(screen.queryByText('Old Agency')).toBeNull();
  });

  it('checks the invitation code, then sends the join request', async () => {
    replies['POST /agencies/ag1/verify-code'] = { body: { valid: true } };
    const onChange = renderSection();
    fireEvent.click(screen.getByText('agencies:management.joinAnAgency'));
    const select = await screen.findByLabelText(/agencies:management.selectAgency/);
    await screen.findByRole('option', { name: /Drita Homes/ });
    fireEvent.change(select, { target: { value: 'ag1' } });
    fireEvent.change(screen.getByLabelText(/agencies:management.agencyInvitationCode/), { target: { value: 'agy-abc' } });
    fireEvent.click(screen.getByText('agencies:management.sendJoinRequest'));

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const request = sent.find(r => r.method === 'POST' && r.path === '/agency-join-requests');
    expect(request?.body).toEqual({ agencyId: 'ag1', message: 'Join request with invitation code: AGY-ABC' });
  });

  it('a refused coupon shows the message for its error code', async () => {
    replies['POST /agencies/coupons/redeem'] = { status: 400, body: { code: 'COUPON_ALREADY_USED', message: 'used' } };
    renderSection();
    fireEvent.click(screen.getByText('agencies:management.joinAnAgency'));
    fireEvent.click(screen.getByText('agencies:management.agentCoupon'));
    fireEvent.change(screen.getByLabelText(/agencies:management.agentCouponCode/), { target: { value: 'drh-12345678' } });
    fireEvent.click(screen.getByText('agencies:management.redeemCoupon'));

    expect((await screen.findByRole('alert')).textContent).toContain('common:ui.agencyManagementSection.thisCouponHasAlreadyBeen');
    expect(sent.find(r => r.path === '/agencies/coupons/redeem')?.body).toEqual({ couponCode: 'DRH-12345678' });
  });

  it('a badly formed coupon is refused before asking the server', async () => {
    renderSection();
    fireEvent.click(screen.getByText('agencies:management.joinAnAgency'));
    fireEvent.click(screen.getByText('agencies:management.agentCoupon'));
    fireEvent.change(screen.getByLabelText(/agencies:management.agentCouponCode/), { target: { value: 'nope' } });
    fireEvent.click(screen.getByText('agencies:management.redeemCoupon'));

    expect((await screen.findByRole('alert')).textContent).toContain('invalidCodeFormatExpectedAbc');
    expect(sent.some(r => r.path === '/agencies/coupons/redeem')).toBe(false);
  });

  it('a redeemed coupon updates the user and welcomes them to the agency', async () => {
    replies['POST /agencies/coupons/redeem'] = { body: {
      subscription: { tier: 'pro', status: 'active', listingsLimit: 30, expiresAt: '2027-11-01T00:00:00Z' },
      agency: { id: 'ag1', name: 'Drita Homes' },
    } };
    const onChange = renderSection();
    fireEvent.click(screen.getByText('agencies:management.joinAnAgency'));
    fireEvent.click(screen.getByText('agencies:management.agentCoupon'));
    fireEvent.change(screen.getByLabelText(/agencies:management.agentCouponCode/), { target: { value: 'DRH-12345678' } });
    fireEvent.click(screen.getByText('agencies:management.redeemCoupon'));

    expect(await screen.findByText('agencies:management.welcomeToAgency')).toBeTruthy();
    expect(h.dispatch).toHaveBeenCalledWith(expect.objectContaining({
      type: 'UPDATE_USER', payload: expect.objectContaining({ agencyId: 'ag1', agencyName: 'Drita Homes' }),
    }));
    expect(onChange).toHaveBeenCalled();
  });

  it('leaving asks first, then drops the agency from the user', async () => {
    replies['POST /agents/leave-agency'] = { body: { success: true, subscriptionRevoked: false } };
    const onChange = renderSection({ ...AGENT, agencyName: 'Drita Homes', agencyId: 'ag1' } as User);
    fireEvent.click(screen.getByText('agencies:management.leaveAgency'));

    await waitFor(() => expect(onChange).toHaveBeenCalled());
    expect(h.confirm).toHaveBeenCalled();
    expect(h.dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: 'UPDATE_USER', payload: expect.objectContaining({ agencyId: null }) }));
  });
});
