import { useState, useEffect } from 'react';
import { getActivityLog, getActivityDashboard, getActivityHeatmap, getRecentSubscriptions } from '../../data/activityLogApi';
import { useLatestRef } from '@/src/shared/hooks/useLatestRef';
import type { ActivityItem, DashboardStats, HeatmapData, SubscriptionEvent } from '../../domain/activityLog';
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

export function useActivityLog() {
  const [activeTab, setActiveTab] = useState<'activity' | 'analytics' | 'heatmap'>('analytics');
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [heatmapData, setHeatmapData] = useState<HeatmapData | null>(null);
  const [recentSubscriptions, setRecentSubscriptions] = useState<SubscriptionEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filter, setFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<string>('week');

  const fetchActivities = async () => {
    setIsLoading(true);
    try {
      const data = await getActivityLog(currentPage, filter, dateRange);
      setActivities(data.activities || []);
      setTotalPages(data.pagination?.totalPages || 1);
    } catch {
      setActivities([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDashboardStats = async () => {
    setIsLoading(true);
    try {
      const data = await getActivityDashboard(dateRange);
      setDashboardStats(data.summary || null);
    } catch {
      setDashboardStats(null);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchHeatmapData = async () => {
    setIsLoading(true);
    try {
      const data = await getActivityHeatmap(dateRange);
      setHeatmapData(data || null);
    } catch {
      setHeatmapData(null);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRecentSubscriptions = async () => {
    try {
      const data = await getRecentSubscriptions();
      setRecentSubscriptions(data.events || []);
    } catch {
      setRecentSubscriptions([]);
    }
  };

  const load = useLatestRef(() => {
    if (activeTab === 'activity') {
      fetchActivities();
    } else if (activeTab === 'analytics') {
      fetchDashboardStats();
      fetchRecentSubscriptions();
    } else if (activeTab === 'heatmap') {
      fetchHeatmapData();
    }
  });
  useEffect(() => {
    load.current();
  }, [activeTab, currentPage, filter, dateRange, load]);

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
