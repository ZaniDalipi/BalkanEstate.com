/** The account page: listings left, the agency, entering a code, and choosing what stays online. */
import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTestQueryClient } from '@/src/tests/test-utils';
import type { MyPlan } from '../domain/plan';
import { member, own, planWith, RENEWS, shared } from './plans';

vi.unmock('react-i18next');
const { apiRequest, navigate } = vi.hoisted(() => ({ apiRequest: vi.fn(), navigate: vi.fn() }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));
vi.mock('@/src/app/router/navigation', async (original) => ({ ...(await original<object>()), navigate }));
vi.mock('@/src/features/pricing/hooks/usePricingData', () => ({ useProducts: () => ({ data: [{ productId: 'pro_yearly', listingsLimit: 500, privateListings: 35 }] }) }));
vi.mock('@/src/features/properties/api', () => ({
  propertyKeys: { myListings: () => ['mine'] },
  getMyListings: async () => ['One', 'Two', 'Three', 'Four'].map((title, id) => ({ id: String(id + 1), title, address: 'Street', status: 'active' })),
}));

const { MyPlanSection } = await import('../index');
type Call = [string, { method?: string; body?: unknown } | undefined];
let answers: Record<string, () => unknown> = {};
const sent = (method: string) => (apiRequest.mock.calls as Call[]).filter(([, options]) => options?.method === method);

const show = (plan: MyPlan | (() => MyPlan)) => {
  answers['/my-plan'] = () => ({ data: typeof plan === 'function' ? plan() : plan });
  render(<QueryClientProvider client={createTestQueryClient()}><MyPlanSection userId="u" /></QueryClientProvider>);
};

describe('my plan on the account page', () => {
  beforeAll(async () => { await import('@/src/i18n'); });
  beforeEach(() => {
    answers = {};
    navigate.mockReset();
    apiRequest.mockReset().mockImplementation(async (path: string) => {
      const answer = answers[path];
      if (!answer) throw new Error(`No answer for ${path}`);
      return answer();
    });
  });

  it('shows placeholders, then what is left on both sides in an agency', async () => {
    show(planWith({ own: own('month', 35, 5), agency: shared(5500, 120) }, { membership: member('pro') }));
    expect(screen.getByTestId('my-plan-loading')).toBeInTheDocument();
    expect(await screen.findByText('As a private seller')).toBeInTheDocument();
    expect(screen.getByText('30')).toBeInTheDocument();
    expect(screen.getByText('For Adria Homes, shared by everybody')).toBeInTheDocument();
    expect(screen.getByText('You are in Adria Homes with your own Pro')).toBeInTheDocument();
    expect(screen.queryByText('What you get with Pro')).toBeNull();
  });

  it('says so when it cannot be read, and tries again', async () => {
    let online = false;
    answers['/my-plan'] = () => { if (!online) throw new Error('offline'); return { data: planWith({ own: own('online', 3, 0), agency: null }) }; };
    render(<QueryClientProvider client={createTestQueryClient()}><MyPlanSection userId="u" /></QueryClientProvider>);
    const alert = await screen.findByRole('alert', undefined, { timeout: 4000 });
    online = true;
    fireEvent.click(within(alert).getByRole('button', { name: 'Try Again' }));
    expect(await screen.findByText('0 of 3 online')).toBeInTheDocument();
  });

  it('tells an agent on a seat what Pro would add', async () => {
    show(planWith({ own: own('online', 3, 1), agency: shared(5000, 0) }, { membership: member('seat') }));
    fireEvent.click(await screen.findByRole('button', { name: /Pro yearly.*each month: 35.*for the year: 500/ }));
    expect(navigate).toHaveBeenCalled();
  });

  it('counts down for somebody without a seat, checks a code first, and shows why it was refused', async () => {
    show(planWith({ own: own('online', 3, 1), agency: shared(5000, 0) }, { membership: member('waiting', { leaveBy: RENEWS, daysLeft: 7 }) }));
    expect(await screen.findByText('Days left: 7')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Enter an agent code' }));
    const field = screen.getByLabelText('Agent code from your agency');
    fireEvent.change(field, { target: { value: 'nonsense' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use this code' }));
    expect(screen.getByRole('alert')).toHaveTextContent('A code looks like this');
    expect(sent('POST')).toHaveLength(0);

    answers['/agencies/coupons/redeem'] = () => { throw Object.assign(new Error('used'), { code: 'COUPON_ALREADY_USED' }); };
    fireEvent.change(field, { target: { value: 'adr-1234abcd' } });
    fireEvent.click(screen.getByRole('button', { name: 'Use this code' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('already been used');
    expect(sent('POST')[0][1]?.body).toEqual({ couponCode: 'ADR-1234ABCD' });
  });

  it('lets somebody choose which three stay online', async () => {
    show(planWith({ own: own('online', 3, 4), agency: null }, { hiding: { hideOn: RENEWS, limit: 3, online: 4, toHide: 1, keep: [], counts: 'all' } }));
    expect(await screen.findByText('Only 3 listings stay online after 20 January 2027')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Choose what stays online' }));
    const dialog = await screen.findByRole('dialog');
    for (const name of [/One/, /Two/, /Four/]) fireEvent.click(await within(dialog).findByRole('checkbox', { name }));
    expect(within(dialog).getByRole('checkbox', { name: /Three/ })).toBeDisabled();
    answers['/my-plan/keep-listings'] = () => ({ data: null });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sent('PUT')[0][1]?.body).toEqual({ listingIds: ['1', '2', '4'] });
  });

  it('asks the team for more listings, and then says since when it waits', async () => {
    answers['/my-usage'] = () => ({ data: [{ name: 'listings', allowed: 30, used: 2, left: 28, renewsAt: RENEWS, proHelps: false, mayAsk: true, sharedBy: null, askedAt: null }] });
    show(planWith({ own: own('month', 30, 2), agency: null }));
    fireEvent.click(await screen.findByRole('button', { name: 'Request more: Listings' }));
    fireEvent.change(screen.getByLabelText('Your message (optional)'), { target: { value: ' 100 more ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The request was not sent');
    answers['/my-usage/requests'] = () => ({ data: { name: 'listings', askedAt: RENEWS } });
    fireEvent.click(screen.getByRole('button', { name: 'Send request' }));
    expect(await screen.findByText('Our team will look at it and write to you.')).toBeInTheDocument();
    expect(sent('POST')[1][1]?.body).toEqual({ name: 'listings', message: '100 more' });
    expect(screen.getByText(/You asked for more on 20 January 2027/)).toBeInTheDocument();
  });

  it("lets only the owner ask for more of the agency's listings", async () => {
    answers['/my-usage'] = () => ({ data: [
      { name: 'listings', allowed: 30, used: 2, left: 28, renewsAt: RENEWS, proHelps: false, mayAsk: true, sharedBy: null, askedAt: null },
      { name: 'agency_listings', allowed: 5000, used: 2, left: 4998, renewsAt: RENEWS, proHelps: false, mayAsk: false, sharedBy: 'Adria Homes', askedAt: null },
    ] });
    show(planWith({ own: own('month', 30, 2), agency: shared(5000, 2) }, { membership: member('code') }));
    expect(await screen.findByRole('button', { name: 'Request more: Listings' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /agency's listings/ })).toBeNull();
  });

  it('tells the owner of an agency whose plan ended to renew it, and an agent only why they cannot post', async () => {
    show(planWith({ own: own('online', 3, 0), agency: shared(0, 0, false) }, { membership: member('owner', { runs: false }) }));
    expect(await screen.findByText(/Nobody can post for the agency until you renew/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Renew now' }));
    expect(navigate).toHaveBeenCalledWith('/subscribe');
    cleanup();
    show(planWith({ own: own('online', 3, 0), agency: shared(0, 0, false) }, { membership: member('waiting', { runs: false }) }));
    expect(await screen.findByText(/nobody can post for it until it is renewed/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Renew now' })).toBeNull();
  });
});
