import { describe, expect, it } from 'vitest';
import { dashboardCharts, loadErrorKey, maxPeriodViews, shouldRetryStats, statsRetryDelay } from '../domain/dashboardView';
import { PERIOD_OPTIONS } from '../domain/periods';
import { notLiveStatus } from '../domain/analyticsFormat';
import type { DashboardResponse, PropertyStats } from '../domain/viewStats';

describe('loadErrorKey', () => {
  it('reads the status, not the message', () => {
    expect(loadErrorKey(401)).toBe('sessionExpired');
    expect(loadErrorKey(undefined)).toBe('networkError');
    expect(loadErrorKey(500)).toBe('serverError');
    expect(loadErrorKey(503)).toBe('serverError');
    expect(loadErrorKey(403)).toBe('loadFailed');
    expect(loadErrorKey(404)).toBe('loadFailed');
  });
});

describe('retries', () => {
  it('tries twice more, never after a 401', () => {
    expect(shouldRetryStats(0, 500)).toBe(true);
    expect(shouldRetryStats(1, undefined)).toBe(true);
    expect(shouldRetryStats(2, 500)).toBe(false);
    expect(shouldRetryStats(0, 401)).toBe(false);
  });
  it('backs off 1 s, 2 s, 4 s, then at most 10 s', () => {
    expect([0, 1, 2, 3, 4, 10].map(statsRetryDelay)).toEqual([1000, 2000, 4000, 8000, 10000, 10000]);
  });
});

describe('dashboardCharts', () => {
  it('fills zeros without a dashboard', () => {
    expect(dashboardCharts(undefined)).toEqual({
      weeklyData: [0, 0, 0, 0, 0, 0, 0],
      deviceStats: { desktop: 0, mobile: 0, tablet: 0 },
      trafficStats: { direct: 0, search: 0, social: 0, email: 0, other: 0 },
    });
  });
  it('puts this week on the last day when the plan has no daily data', () => {
    const d = { overview: { weeklyViews: 42 }, weeklyViewsData: null, deviceBreakdown: null, trafficSources: null } as unknown as DashboardResponse;
    expect(dashboardCharts(d).weeklyData).toEqual([0, 0, 0, 0, 0, 0, 42]);
  });
  it('uses the server data when there is some', () => {
    const d = {
      overview: { weeklyViews: 1 }, weeklyViewsData: [1, 2, 3, 4, 5, 6, 7],
      deviceBreakdown: { desktop: 1, mobile: 2, tablet: 3 }, trafficSources: { direct: 1, search: 2, social: 3, email: 4, other: 5 },
    } as unknown as DashboardResponse;
    expect(dashboardCharts(d)).toEqual({ weeklyData: [1, 2, 3, 4, 5, 6, 7], deviceStats: d.deviceBreakdown, trafficStats: d.trafficSources });
  });
});

describe('maxPeriodViews', () => {
  it('is the highest period count, and at least 1', () => {
    const rows = [{ periodViews: 3 }, { periodViews: 9 }, { periodViews: 0 }] as PropertyStats[];
    expect(maxPeriodViews(rows)).toBe(9);
    expect(maxPeriodViews([])).toBe(1);
    expect(maxPeriodViews(undefined)).toBe(1);
    expect(maxPeriodViews([{ periodViews: 0 }] as PropertyStats[])).toBe(1);
  });
});

describe('PERIOD_OPTIONS', () => {
  it('offers 7, 30 and 90 days', () => {
    expect(PERIOD_OPTIONS.map(o => o.value)).toEqual(['7d', '30d', '90d']);
  });
});

describe('notLiveStatus', () => {
  it('flags only the known not-live statuses', () => {
    expect(['pending', 'sold', 'rented', 'draft'].map(notLiveStatus)).toEqual(['pending', 'sold', 'rented', 'draft']);
    expect(notLiveStatus('active')).toBeUndefined();
    expect(notLiveStatus('archived')).toBeUndefined();
    expect(notLiveStatus(undefined)).toBeUndefined();
  });
});
