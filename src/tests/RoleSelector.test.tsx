/** Choosing how to post a listing: the plan's name, what is left on each side, and why one cannot be chosen. */
import React from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { UserRole, type User } from '@/types';
import { member, own, planWith, shared } from '@/src/features/my-plan/tests/plans';
import type { MyPlan } from '@/src/features/my-plan';
import { createTestQueryClient } from './test-utils';

vi.unmock('react-i18next');
const { apiRequest } = vi.hoisted(() => ({ apiRequest: vi.fn() }));
vi.mock('@/src/shared/api', async (original) => ({ ...(await original<object>()), apiRequest }));

const { default: RoleSelector } = await import('../features/seller/components/RoleSelector');

const account = (tier: string, agent = false, more: object = {}): User => ({
  id: 'u', name: 'Somebody', role: agent ? 'agent' : 'private_seller', availableRoles: agent ? ['private_seller', 'agent'] : ['private_seller'],
  subscription: { tier, status: 'active', listingsLimit: 0, activeListingsCount: 0, privateSellerCount: 0, agentCount: 0, ...more },
}) as unknown as User;

const onRoleSelect = vi.fn();
const onSwitchRole = vi.fn();
const show = (user: User, plan: MyPlan | Error, selected = UserRole.PRIVATE_SELLER) => {
  apiRequest.mockImplementation(async () => { if (plan instanceof Error) throw plan; return { data: plan }; });
  const client = createTestQueryClient();
  return render(<QueryClientProvider client={client}><RoleSelector currentUser={user} selectedRole={selected} onRoleSelect={onRoleSelect} onSwitchRole={onSwitchRole} /></QueryClientProvider>);
};
const card = (name: string) => screen.getByText(name, { selector: 'h4' }).closest('button') as HTMLButtonElement;

describe('RoleSelector', () => {
  beforeAll(async () => { await import('@/src/i18n'); });
  beforeEach(() => { apiRequest.mockReset(); onRoleSelect.mockReset(); });

  it('shows Pro with what is left of the month, and when new ones start', async () => {
    show(account('pro'), planWith({ own: own('month', 30, 2), agency: null }));
    expect(await screen.findByText(/2 of 30 used/)).toHaveTextContent('New ones on 20 January 2027');
    expect(screen.getByText('28')).toBeInTheDocument();
    expect(screen.getByText('Pro')).toBeInTheDocument();
  });

  it('shows the free plan by how many are online', async () => {
    show(account('free'), planWith({ own: own('online', 3, 1), agency: null }));
    expect(await screen.findByText('1 of 3 online')).toBeInTheDocument();
    expect(screen.getByText('Free')).toBeInTheDocument();
  });

  it('tells a buyer without a plan before they fill in the form, but not with Buyer Pro', async () => {
    const buyer = (tier: string) => ({ ...account(tier), role: 'buyer' }) as User;
    const { unmount } = show(buyer('free'), planWith({ own: own('online', 3, 0), agency: null }));
    expect(screen.getByRole('alert')).toHaveTextContent('Buyers cannot create property listings');
    fireEvent.click(screen.getByRole('button', { name: 'Switch Role' }));
    expect(onSwitchRole).toHaveBeenCalledOnce();
    // It is inside the listing form, which must not be sent by it
    expect(screen.getByRole('button', { name: 'Switch Role' })).toHaveAttribute('type', 'button');
    expect(screen.queryByText('Private Seller', { selector: 'h4' })).toBeNull();
    unmount();
    show(buyer('buyer'), planWith({ own: own('online', 3, 0), agency: null }));
    expect(await screen.findByText('0 of 3 online')).toBeInTheDocument();
  });

  it('counts free for somebody without any plan data', async () => {
    show({ ...account('free'), subscription: undefined } as User, planWith({ own: own('online', 3, 2), agency: null }));
    expect(await screen.findByText('2 of 3 online')).toBeInTheDocument();
    expect(screen.getByText('Free')).toBeInTheDocument();
  });

  it('counts free when the plan has ended, whatever it was', async () => {
    show(account('pro', false, { status: 'expired' }), planWith({ own: own('online', 3, 2), agency: null }));
    expect(await screen.findByText('Free')).toBeInTheDocument();
    expect(screen.queryByText('Pro')).toBeNull();
  });

  it('says how many were posted in each role', async () => {
    show(account('pro', true, { privateSellerCount: 2, agentCount: 3 }), planWith({ own: own('month', 30, 5), agency: null }));
    expect(card('Private Seller')).toHaveTextContent('(2 as private seller)');
    expect(card('Agent')).toHaveTextContent('(3 as agent)');
    expect(await screen.findAllByText(/5 of 30 used/)).toHaveLength(2);
  });

  it('keeps the two sides of an agency member apart, and only blocks the one that is used up', async () => {
    show(account('agency_agent', true), planWith({ own: own('month', 30, 30), agency: shared(5000, 4000) }, { membership: member('code') }), UserRole.AGENT);
    expect(await screen.findByText(/4,?000 of 5,?000 used/)).toBeInTheDocument();
    expect(card('Agent')).toHaveTextContent('Adria Homes');
    expect(card('Agent')).toBeEnabled();
    expect(card('Private Seller')).toBeDisabled();
    expect(card('Private Seller')).toHaveTextContent('You have used all 30 listings for this month.');
  });

  it('says what helps when the free plan is used up', async () => {
    show(account('free'), planWith({ own: own('online', 3, 3), agency: null }));
    expect(await screen.findByText('You already have 3 listings online. Get Pro, or take one offline first.')).toBeInTheDocument();
    fireEvent.click(card('Private Seller'));
    expect(onRoleSelect).not.toHaveBeenCalled();
  });

  it("cannot post for an agency whose plan has ended", async () => {
    show(account('pro', true), planWith({ own: own('month', 30, 0), agency: shared(0, 0, false) }, { membership: member('pro', { runs: false }) }));
    expect(await screen.findByText(/Nobody can post for it until it is renewed/)).toBeInTheDocument();
    expect(card('Agent')).toBeDisabled();
    expect(card('Private Seller')).toBeEnabled();
  });

  it.each([['agency_owner', 'Agency Owner'], ['agency_agent', 'Agency Agent']])('names the plan of an agency: %s', async (tier, badge) => {
    show(account(tier, true), planWith({ own: own('month', 30, 0), agency: shared(5000, 0) }, { membership: member('owner') }));
    expect((await screen.findAllByText(badge)).length).toBeGreaterThanOrEqual(1);
  });

  it('shows placeholders while loading, never zeros, and lets the server decide when it fails', async () => {
    show(account('pro'), new Error('offline'));
    expect(screen.getByTestId('role-card-loading')).toBeInTheDocument();
    expect(screen.queryByText('0')).toBeNull();
    fireEvent.click(card('Private Seller'));
    expect(onRoleSelect).toHaveBeenCalledWith(UserRole.PRIVATE_SELLER);
  });
});
