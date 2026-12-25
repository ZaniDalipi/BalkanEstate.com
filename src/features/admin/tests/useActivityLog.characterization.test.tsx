/**
 * Characterization of useActivityLog before its loads became queries: what
 * each tab asks for (with the page, category and date range), what it keeps
 * from the answers or a failure, the loading flag, and the time labels.
 */
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const m = vi.hoisted(() => ({
  getActivityLog: vi.fn(), getActivityDashboard: vi.fn(), getActivityHeatmap: vi.fn(), getRecentSubscriptions: vi.fn(),
}));
vi.mock('@/src/features/admin/data/activityLogApi', () => m);

import { useActivityLog } from '@/src/features/admin/presentation/hooks/useActivityLog';

const summary = { totalUsers: 3 };
const events = [{ id: 'e1' }];
const activities = [{ id: 'a1' }, { id: 'a2' }];
const heat = { cells: [1] };

// A provider in case the hook reads a query cache (each test its own, no retries).
const setup = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: React.ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return renderHook(() => useActivityLog(), { wrapper });
};

describe('useActivityLog (characterization)', () => {
  beforeEach(() => {
    Object.values(m).forEach(f => f.mockReset());
    m.getActivityDashboard.mockResolvedValue({ summary });
    m.getRecentSubscriptions.mockResolvedValue({ events });
    m.getActivityLog.mockResolvedValue({ activities, pagination: { totalPages: 4 } });
    m.getActivityHeatmap.mockResolvedValue(heat);
  });
  afterEach(() => vi.useRealTimers());

  it('opens on the analytics tab: the week summary and the recent subscriptions', async () => {
    const { result } = setup();
    expect([result.current.activeTab, result.current.isLoading, result.current.dateRange, result.current.filter]).toEqual(['analytics', true, 'week', 'all']);
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await waitFor(() => expect(result.current.recentSubscriptions).toEqual(events));
    expect(m.getActivityDashboard).toHaveBeenCalledWith('week');
    expect(m.getRecentSubscriptions).toHaveBeenCalledTimes(1);
    expect(result.current.dashboardStats).toEqual(summary);
    expect([m.getActivityLog, m.getActivityHeatmap].map(f => f.mock.calls.length)).toEqual([0, 0]);
  });

  it('a new date range reloads the summary', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.setDateRange('month'));
    await waitFor(() => expect(m.getActivityDashboard).toHaveBeenLastCalledWith('month'));
  });

  it('failed loads keep nothing', async () => {
    m.getActivityDashboard.mockRejectedValue(new Error('x'));
    m.getRecentSubscriptions.mockRejectedValue(new Error('x'));
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect([result.current.dashboardStats, result.current.recentSubscriptions]).toEqual([null, []]);
  });

  it('the activity tab lists a page per category and range', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.setActiveTab('activity'));
    await waitFor(() => expect(result.current.activities).toEqual(activities));
    expect(m.getActivityLog).toHaveBeenLastCalledWith(1, 'all', 'week');
    expect([result.current.totalPages, result.current.isLoading]).toEqual([4, false]);
    act(() => result.current.setFilter('user'));
    await waitFor(() => expect(m.getActivityLog).toHaveBeenLastCalledWith(1, 'user', 'week'));
    act(() => result.current.setCurrentPage(3));
    await waitFor(() => expect(m.getActivityLog).toHaveBeenLastCalledWith(3, 'user', 'week'));
    m.getActivityLog.mockResolvedValueOnce({});
    act(() => result.current.setDateRange('today'));
    await waitFor(() => expect(m.getActivityLog).toHaveBeenLastCalledWith(3, 'user', 'today'));
    await waitFor(() => expect(result.current.activities).toEqual([]));
    expect(result.current.totalPages).toBe(1);
  });

  it('a failed activity page shows none', async () => {
    m.getActivityLog.mockRejectedValue(new Error('x'));
    const { result } = setup();
    act(() => result.current.setActiveTab('activity'));
    await waitFor(() => expect(m.getActivityLog).toHaveBeenCalled());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.activities).toEqual([]);
  });

  it('the heatmap tab loads the range heatmap', async () => {
    const { result } = setup();
    act(() => result.current.setActiveTab('heatmap'));
    await waitFor(() => expect(result.current.heatmapData).toEqual(heat));
    expect(m.getActivityHeatmap).toHaveBeenCalledWith('week');
    m.getActivityHeatmap.mockRejectedValueOnce(new Error('x'));
    act(() => result.current.setDateRange('all'));
    await waitFor(() => expect(m.getActivityHeatmap).toHaveBeenLastCalledWith('all'));
    await waitFor(() => expect(result.current.heatmapData).toBeNull());
  });

  it('labels times: minutes, hours, days, then the date', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-06-15T12:00:00Z'));
    const { result } = setup();
    const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
    expect([ago(5 * 60000), ago(3 * 3600000), ago(2 * 86400000)].map(result.current.formatTimestamp)).toEqual(['5m ago', '3h ago', '2d ago']);
    expect(result.current.formatTimestamp('2026-05-01T12:00:00Z')).toBe(new Date('2026-05-01T12:00:00Z').toLocaleDateString());
  });
});
