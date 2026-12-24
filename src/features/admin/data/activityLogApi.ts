/** Admin › Activity: the log, the dashboard summary, the heatmap and recent subscriptions. */
import { apiRequest } from '@/src/infrastructure/api';
import type { ActivityItem, DashboardStats, HeatmapData, SubscriptionEvent } from '../domain/activityLog';

export const getActivityLog = (page: number, category: string, dateRange: string) =>
  apiRequest<{ activities?: ActivityItem[]; pagination?: { totalPages?: number } }>(
    `/analytics/activity-log?page=${page}&category=${category}&dateRange=${dateRange}`,
    { requiresAuth: true }
  );

export const getActivityDashboard = (dateRange: string) =>
  apiRequest<{ summary?: DashboardStats }>(`/analytics/dashboard?dateRange=${dateRange}`, { requiresAuth: true });

export const getActivityHeatmap = (dateRange: string) =>
  apiRequest<HeatmapData | null>(`/analytics/heatmap?dateRange=${dateRange}`, { requiresAuth: true });

export const getRecentSubscriptions = () =>
  apiRequest<{ events?: SubscriptionEvent[] }>(`/analytics/subscriptions/recent?limit=5`, { requiresAuth: true });
