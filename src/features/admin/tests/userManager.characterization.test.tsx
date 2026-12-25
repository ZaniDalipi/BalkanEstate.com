/**
 * Characterization of the admin user list before its split: loading, a page
 * of users (subscribed agent, free buyer) syncing with messages and pages, and
 * an empty list (snapshots), plus what the filters, verification toggles, row
 * buttons, pages and the detail windows get.
 */
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { User } from '@/src/features/admin/domain/adminUser';

const h = vi.hoisted(() => ({ state: {} as Record<string, unknown>, detail: vi.fn() }));
vi.mock('@/src/features/admin/presentation/hooks/useUserManager', () => ({ useUserManager: () => h.state }));
vi.mock('@/src/features/admin/presentation/components/UserManagerDetail', () => ({
  default: (p: Record<string, unknown>) => { h.detail(p); return <div data-testid="detail" />; },
}));
vi.mock('@/src/features/admin/presentation/components/roles/ClaimSuperAdminCard', () => ({ ClaimSuperAdminCard: () => <div data-testid="claim" /> }));
vi.mock('@/src/shared/components/avatar/UserAvatar', () => ({
  default: ({ alt, seed }: { alt: string; seed?: string }) => <span data-testid="avatar">{`${alt}|${seed}`}</span>,
}));

import UserManager from '@/src/features/admin/presentation/components/UserManager';

const agent = {
  _id: 'u1', name: 'Marko', email: 'marko@example.test', phone: '+382 1', role: 'agent', agencyName: 'Adriatic', isSubscribed: true,
  isEmailVerified: true, licenseVerified: false, subscriptionPlan: 'agent_pro', subscriptionStatus: 'active',
  subscriptionExpiresAt: '2027-01-01', subscriptionSource: 'stripe', createdAt: '2026-01-02T10:00:00Z',
} as User;
const buyer = {
  _id: 'u2', name: 'Ana', email: 'ana@example.test', role: 'private_seller', isSubscribed: false, createdAt: '2026-02-03T10:00:00Z',
} as User;
const verifiedAgent = { ...agent, _id: 'u3', licenseVerified: true, subscriptionPlan: undefined, subscriptionType: 'pro', subscriptionStatus: undefined, subscriptionExpiresAt: undefined, subscriptionSource: undefined } as User;

const base = () => ({
  users: [agent, buyer, verifiedAgent], isLoading: false, error: null as string | null, successMessage: null as string | null,
  isRefetching: false, refetch: vi.fn(), searchQuery: 'mar', setSearchQuery: vi.fn(), filterRole: 'all', setFilterRole: vi.fn(),
  filterSubscription: 'all', setFilterSubscription: vi.fn(), filterVerification: 'all', setFilterVerification: vi.fn(),
  isEditModalOpen: false, setIsEditModalOpen: vi.fn(), editingUser: null, editForm: {}, setEditForm: vi.fn(),
  isDetailModalOpen: false, setIsDetailModalOpen: vi.fn(), viewingUser: null, currentPage: 1, setCurrentPage: vi.fn(),
  totalPages: 1, totalUsers: 3, handleEditUser: vi.fn(), handleViewUser: vi.fn(), handleUpdateUser: vi.fn(),
  handleToggleEmailVerification: vi.fn(), handleToggleLicenseVerification: vi.fn(), handleDeleteUser: vi.fn(),
  formatDate: (d: string) => `D(${d})`, formatDateTime: (d: string) => `DT(${d})`, getRoleBadgeColor: (r: string) => `role-${r}`,
});
type State = ReturnType<typeof base>;
const s = () => h.state as unknown as State;

describe('UserManager (characterization)', () => {
  beforeEach(() => { h.state = base(); h.detail.mockReset(); });

  it('loading before the first page', () => {
    h.state = { ...base(), isLoading: true, users: [] };
    expect(render(<UserManager />).container.innerHTML).toMatchSnapshot();
  });

  it('a page of users, syncing, with both messages and pages', () => {
    h.state = { ...base(), isRefetching: true, successMessage: 'Saved', error: 'Oops', totalPages: 4, currentPage: 2 };
    expect(render(<UserManager />).container.innerHTML).toMatchSnapshot();
  });

  it('an empty, idle list', () => {
    h.state = { ...base(), users: [], totalUsers: 0 };
    expect(render(<UserManager />).container.innerHTML).toMatchSnapshot();
  });

  it('refresh, search and filters call the hook', () => {
    render(<UserManager />);
    fireEvent.click(screen.getByTitle('admin:ui.userManager.refreshUsers'));
    expect(s().refetch).toHaveBeenCalledTimes(1);
    fireEvent.change(screen.getByDisplayValue('mar'), { target: { value: 'an' } });
    const [role, verification, subscription] = screen.getAllByRole('combobox');
    fireEvent.change(role, { target: { value: 'agent' } });
    fireEvent.change(verification, { target: { value: 'unverified' } });
    fireEvent.change(subscription, { target: { value: 'free' } });
    expect(s().setSearchQuery).toHaveBeenCalledWith('an');
    expect(s().setFilterRole).toHaveBeenCalledWith('agent');
    expect(s().setFilterVerification).toHaveBeenCalledWith('unverified');
    expect(s().setFilterSubscription).toHaveBeenCalledWith('free');
  });

  it('the verification toggles and row buttons act on their user', () => {
    render(<UserManager />);
    fireEvent.click(screen.getAllByTitle('Click to unverify email')[0]);
    fireEvent.click(screen.getByTitle('Click to verify email'));
    fireEvent.click(screen.getByTitle('Click to verify license'));
    fireEvent.click(screen.getByTitle('Click to unverify license'));
    expect(s().handleToggleEmailVerification.mock.calls).toEqual([['u1', true], ['u2', false]]);
    expect(s().handleToggleLicenseVerification.mock.calls).toEqual([['u1', false], ['u3', true]]);
    fireEvent.click(screen.getAllByTitle('admin:ui.userManager.viewDetails')[1]);
    fireEvent.click(screen.getAllByTitle('admin:ui.userManager.editUser')[0]);
    fireEvent.click(screen.getAllByTitle('admin:ui.userManager.deleteUser')[2]);
    expect(s().handleViewUser).toHaveBeenCalledWith(buyer);
    expect(s().handleEditUser).toHaveBeenCalledWith(agent);
    expect(s().handleDeleteUser).toHaveBeenCalledWith('u3', 'Marko');
  });

  it('pages step within bounds; the detail windows get the hook state', () => {
    h.state = { ...base(), totalPages: 3, currentPage: 2, error: 'E' };
    render(<UserManager />);
    fireEvent.click(screen.getByText('admin:ui.userManager.previous'));
    fireEvent.click(screen.getByText('admin:ui.userManager.next'));
    const [prev, next] = s().setCurrentPage.mock.calls.map(c => c[0] as (p: number) => number);
    expect([prev(1), prev(2), next(2), next(3)]).toEqual([1, 1, 3, 3]);
    const p = h.detail.mock.calls.at(-1)![0];
    expect(Object.keys(p).sort()).toEqual([
      'editError', 'editForm', 'editingUser', 'formatDate', 'formatDateTime', 'getRoleBadgeColor', 'handleEditUser',
      'handleUpdateUser', 'isDetailModalOpen', 'isEditModalOpen', 'onUserUpdated', 'setEditForm', 'setIsDetailModalOpen',
      'setIsEditModalOpen', 'viewingUser',
    ]);
    expect([p.onUserUpdated, p.editError, p.handleUpdateUser]).toEqual([s().refetch, 'E', s().handleUpdateUser]);
  });
});
