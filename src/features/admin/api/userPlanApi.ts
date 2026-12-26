import { apiRequest } from '@/src/shared/api';

export type UserPlanChange =
  | { isSubscribed: false; reason: string }
  | { isSubscribed: true; subscriptionPlan: string; subscriptionStartedAt?: string; subscriptionExpiresAt: string; reason: string };

export interface GivenPlan { productId: string; productName: string; tier: string; listingsLimit: number; expiresAt: string }

export const changeUserPlan = (userId: string, change: UserPlanChange): Promise<{ success: boolean; plan?: GivenPlan }> =>
  apiRequest(`/admin/subscriptions/manage/${userId}`, { method: 'PATCH', body: change, requiresAuth: true });
