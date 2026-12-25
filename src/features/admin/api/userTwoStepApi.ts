import { apiRequest } from '@/src/shared/api';

export interface UserTwoStep { enabled: boolean; mayReset: boolean }

export const getUserTwoStep = (userId: string): Promise<UserTwoStep> =>
  apiRequest(`/admin/users/${userId}/two-step`, { requiresAuth: true });

/** `code` is from the app of the super admin who does it. */
export const resetUserTwoStep = (userId: string, code: string): Promise<{ removed: boolean }> =>
  apiRequest(`/admin/users/${userId}/two-step/reset`, { method: 'POST', body: { code }, requiresAuth: true });
