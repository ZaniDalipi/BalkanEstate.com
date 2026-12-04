import { apiRequest } from '@/src/infrastructure/api';
import type { PushSubscriptionBody } from '../domain/push';

/** The server's VAPID public key, or undefined when Web Push is not configured. */
export const fetchVapidPublicKey = async (): Promise<string | undefined> =>
  (await apiRequest<{ publicKey?: string }>('/push/vapid-public-key'))?.publicKey;

export const registerPushSubscription = async (subscription: PushSubscriptionBody): Promise<void> => {
  await apiRequest('/push/subscribe', { method: 'POST', body: { subscription }, requiresAuth: true });
};

export const unregisterPushSubscription = async (endpoint: string): Promise<void> => {
  await apiRequest('/push/unsubscribe', { method: 'POST', body: { endpoint }, requiresAuth: true });
};
