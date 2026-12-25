/**
 * Characterization of the admin dashboard before its split: loading, the
 * error card, a full dashboard, an empty one and the licence error (snapshots),
 * and which buttons refetch.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { AdminStats, PendingLicenseAgent } from '@/src/features/admin/domain/adminStats';

type Q<T> = { data?: T; isFetching?: boolean; isError?: boolean; refetch: ReturnType<typeof vi.fn> };
const h = vi.hoisted(() => ({
  stats: null as unknown as Q<AdminStats>,
  licenses: null as unknown as Q<PendingLicenseAgent[]>,
}));
vi.mock('@/src/features/admin/presentation/hooks/useAdminStats', () => ({
  useAdminStats: () => h.stats,
  usePendingLicenseAgents: () => h.licenses,
}));
vi.mock('@/src/shared/components/avatar/UserAvatar', () => ({
  default: ({ alt, seed }: { alt: string; seed?: string }) => <span data-testid="avatar">{`${alt}|${seed}`}</span>,
}));

import AnalyticsDashboard from '@/src/features/admin/presentation/components/AnalyticsDashboard';

const stats: AdminStats = {
  overview: {
    totalUsers: 1520, totalAgents: 40, totalAgencies: 7, totalProperties: 3100, activeDiscountCodes: 2,
    totalInquiries: 12000, newInquiries: 5, unverifiedUsers: 0,
  },
  recentActivity: [
    { type: 'user', message: 'Ana joined', timestamp: '2m ago', user: 'ana@example.test' },
    { type: 'property', message: 'New villa', timestamp: '5m ago' },
    { type: 'inquiry', message: 'Question', timestamp: '1h ago' },
    { type: 'verification', message: 'Licence sent', timestamp: '2h ago' },
    { type: 'discount', message: 'Code made', timestamp: '3h ago' },
    { type: 'other', message: 'Something', timestamp: '4h ago' },
  ],
  trends: { users: 12, properties: -3, inquiries: 0 },
};
const agents: PendingLicenseAgent[] = [
  { _id: 'a1', name: 'Marko', email: 'marko@example.test', createdAt: '2026-01-01' },
  { _id: 'a2', name: '', email: 'nina@example.test', createdAt: '2026-01-02' },
];

const set = (s: Partial<Q<AdminStats>>, l: Partial<Q<PendingLicenseAgent[]>> = {}) => {
  h.stats = { refetch: vi.fn(), ...s };
  h.licenses = { data: agents, refetch: vi.fn(), ...l };
};

describe('AnalyticsDashboard (characterization)', () => {
  // The "last updated" clock reads the machine's zone: pin it so snapshots don't.
  beforeEach(() => { vi.spyOn(Date.prototype, 'toLocaleTimeString').mockReturnValue('12:34:56'); });
  afterEach(() => vi.restoreAllMocks());

  it('loading before the first figures', () => {
    set({ isFetching: true });
    const { container } = render(<AnalyticsDashboard />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('the error card refetches', () => {
    set({ isError: true });
    const { container } = render(<AnalyticsDashboard />);
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByRole('button'));
    expect(h.stats.refetch).toHaveBeenCalledTimes(1);
  });

  it('a full dashboard, still refreshing', () => {
    set({ data: stats, isFetching: true });
    const { container } = render(<AnalyticsDashboard />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('an empty dashboard with the licence error', () => {
    set({ data: { overview: { totalUsers: 0, totalAgents: 0, totalAgencies: 0, totalProperties: 0, activeDiscountCodes: 0 } } },
      { data: undefined, isError: true });
    const { container } = render(<AnalyticsDashboard />);
    expect(container.innerHTML).toMatchSnapshot();
    fireEvent.click(screen.getByText('common.retry'));
    expect(h.licenses.refetch).toHaveBeenCalledTimes(1);
  });

  it('no pending licences', () => {
    set({ data: stats }, { data: [] });
    render(<AnalyticsDashboard />);
    expect(screen.getByText('analyticsDashboard.noPendingLicenses')).toBeTruthy();
  });

  it('the header and quick-action refresh buttons refetch the figures', () => {
    set({ data: stats });
    render(<AnalyticsDashboard />);
    fireEvent.click(screen.getByText('common.refresh'));
    fireEvent.click(screen.getByText('analyticsDashboard.refreshData'));
    expect(h.stats.refetch).toHaveBeenCalledTimes(2);
  });
});
