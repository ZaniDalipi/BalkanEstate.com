import { apiRequest } from '@/src/infrastructure/api';
import type { AppNotification } from '../domain/notification';

// Lists and counts are encrypted in transit (they may name people and listings).
const READ = { requiresAuth: true, encryptResponse: true } as const;

export const fetchUnreadCount = async (): Promise<number> =>
  (await apiRequest<{ count: number }>('/notifications/unread-count', READ)).count || 0;

/** The newest notifications, newest first. */
export const fetchNotifications = async (limit: number): Promise<AppNotification[]> =>
  (await apiRequest<{ notifications: AppNotification[] }>(`/notifications?limit=${limit}`, READ)).notifications || [];

export const markNotificationRead = async (id: string): Promise<void> => {
  await apiRequest(`/notifications/${id}/read`, { method: 'PATCH', requiresAuth: true });
};

export const markAllNotificationsRead = async (): Promise<void> => {
  await apiRequest('/notifications/read-all', { method: 'PATCH', requiresAuth: true });
};
