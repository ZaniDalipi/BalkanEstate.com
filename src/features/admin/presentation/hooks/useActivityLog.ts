import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getActivityLog, getActivityDashboard, getActivityHeatmap, getRecentSubscriptions } from '../../data/activityLogApi';
import { adminKeys } from '../../data/adminKeys';
import type { ActivityItem, SubscriptionEvent } from '../../domain/activityLog';
export type { ActivityItem, DashboardStats, HeatmapData, SubscriptionEvent } from '../../domain/activityLog';

export const filterOptions = [
  { value: 'all', label: 'All Activities' },
  { value: 'user', label: 'User Actions' },
  { value: 'subscription', label: 'Subscriptions' },
  { value: 'property', label: 'Property Actions' },
  { value: 'inquiry', label: 'Inquiries' },
  { value: 'navigation', label: 'Navigation' },
  { value: 'search', label: 'Searches' },
  { value: 'admin', label: 'Admin' },
  { value: 'system', label: 'System' },
];

export const dateRangeOptions = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This Week' },
  { value: 'month', label: 'This Month' },
  { value: 'all', label: 'All Time' },
];

const NO_ACTIVITIES: ActivityItem[] = [];
const NO_EVENTS: SubscriptionEvent[] = [];

/**
 * The activity screen: each tab's data is a query that runs while that tab
 * is open (the activity page per category and range; the summary and the
 * five newest subscriptions; the heatmap per range). A failed load shows
 * nothing, as before.
 */
export function useActivityLog() {
  const [activeTab, setActiveTab] = useState<'activity' | 'analytics' | 'heatmap'>('analytics');
  const [currentPage, setCurrentPage] = useState(1);
  const [filter, setFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<string>('week');

  const log = useQuery({
    queryKey: adminKeys.activityLog({ page: currentPage, category: filter, dateRange }),
    queryFn: () => getActivityLog(currentPage, filter, dateRange),
    enabled: activeTab === 'activity',
    placeholderData: keepPreviousData,
  });
  const summary = useQuery({
    queryKey: adminKeys.activitySummary(dateRange),
    queryFn: () => getActivityDashboard(dateRange),
    enabled: activeTab === 'analytics',
    placeholderData: keepPreviousData,
  });
  const subscriptions = useQuery({
    queryKey: adminKeys.recentSubscriptions(5),
    queryFn: getRecentSubscriptions,
    enabled: activeTab === 'analytics',
  });
  const heatmap = useQuery({
    queryKey: adminKeys.activityHeatmap(dateRange),
    queryFn: () => getActivityHeatmap(dateRange),
    enabled: activeTab === 'heatmap',
    placeholderData: keepPreviousData,
  });

  const activities = (!log.isError && log.data?.activities) || NO_ACTIVITIES;
  const totalPages = (!log.isError && log.data?.pagination?.totalPages) || 1;
  const dashboardStats = (!summary.isError && summary.data?.summary) || null;
  const recentSubscriptions = (!subscriptions.isError && subscriptions.data?.events) || NO_EVENTS;
  const heatmapData = (!heatmap.isError && heatmap.data) || null;
  // As before: loading while the open tab's main load runs.
  const isLoading = { activity: log, analytics: summary, heatmap }[activeTab].isFetching;

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return {
    activeTab,
    setActiveTab,
    activities,
    dashboardStats,
    heatmapData,
    recentSubscriptions,
    isLoading,
    currentPage,
    setCurrentPage,
    totalPages,
    filter,
    setFilter,
    dateRange,
    setDateRange,
    formatTimestamp,
  };
}
