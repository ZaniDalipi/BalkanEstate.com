/** The statistics tab's requests. */
import { apiRequest } from '@/src/infrastructure/api';
import type { SalesHistory, SubscriptionInfo, UserStats } from '../domain/profileStats';

/** The current paid subscription, or null. */
export const getCurrentSubscription = async (): Promise<SubscriptionInfo | null> => {
  const data = await apiRequest<{ subscription?: SubscriptionInfo | null }>('/subscriptions/current', { requiresAuth: true });
  const sub = data.subscription;
  return sub ? { productId: sub.productId, status: sub.status, expirationDate: sub.expirationDate } : null;
};

/** Recounts the seller's numbers on the server and answers with them. */
export const syncMyStats = async (): Promise<UserStats> =>
  (await apiRequest<{ stats: UserStats }>('/auth/sync-stats', { method: 'POST', requiresAuth: true })).stats;

/** The numbers as last counted. */
export const getMyStats = async (): Promise<UserStats> =>
  (await apiRequest<{ stats: UserStats }>('/auth/my-stats', { requiresAuth: true })).stats;

/** The seller's latest fifty sales. */
export const getMySales = (): Promise<SalesHistory> =>
  apiRequest<SalesHistory>('/sales-history/my-sales?limit=50', { requiresAuth: true });
