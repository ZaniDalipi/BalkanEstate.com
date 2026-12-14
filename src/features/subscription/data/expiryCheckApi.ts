/**
 * The expiry check, on its own: the App shell runs it on every page, so it stays
 * apart from the subscription tab's requests (which load with the tab).
 */
import { apiRequest } from '@/src/infrastructure/api/httpClient';
import type { ExpiryCheckResult } from '../domain/subscriptionTypes';

/** Whether the plan has expired or expires soon. */
export const checkSubscriptionExpiry = (): Promise<ExpiryCheckResult> =>
  apiRequest('/subscriptions/expiry-check', { requiresAuth: true });
