/** Admin › Users: list, edit, role, delete. */
import { apiRequest } from '@/src/infrastructure/api';
import type { User as AdminUser } from '../domain/adminUser';

export const getUsers = async (params?: {
  page?: number;
  limit?: number;
  role?: string;
  search?: string;
}): Promise<{ users: AdminUser[]; pagination?: { totalPages?: number; total?: number } }> => {
  const queryParams = new URLSearchParams();
  if (params?.page) queryParams.append('page', String(params.page));
  if (params?.limit) queryParams.append('limit', String(params.limit));
  if (params?.role) queryParams.append('role', params.role);
  if (params?.search) queryParams.append('search', params.search);

  return apiRequest(`/admin/users?${queryParams.toString()}`, {
    requiresAuth: true,
  });
};

export const updateUserRole = async (
  userId: string,
  role: string
): Promise<unknown> => {
  return apiRequest(`/admin/users/${userId}/role`, {
    method: 'PUT',
    body: { role },
    requiresAuth: true,
  });
};

export interface UserUpdateData {
  name?: string;
  email?: string;
  phone?: string;
  city?: string;
  country?: string;
  role?: string;
  licenseNumber?: string;
  licenseVerified?: boolean;
  isEmailVerified?: boolean;
  isSubscribed?: boolean;
  subscriptionPlan?: string;
  subscriptionStatus?: string;
  agencyName?: string;
  isEnterpriseTier?: boolean;
}

export const updateUser = async (
  userId: string,
  data: UserUpdateData
): Promise<unknown> => {
  return apiRequest(`/admin/users/${userId}`, {
    method: 'PATCH',
    body: data,
    requiresAuth: true,
  });
};

export const deleteUser = async (userId: string): Promise<unknown> => {
  return apiRequest(`/admin/users/${userId}`, {
    method: 'DELETE',
    requiresAuth: true,
  });
};

/** Set a user's monthly listing counter (optionally restarting the month). */
export const setUserListingCounter = (
  userId: string,
  body: { listingsCreatedThisMonth: number; resetMonth: boolean }
) =>
  apiRequest<{
    success: boolean;
    message?: string;
    user?: {
      subscription?: {
        listingsCreatedThisMonth?: number;
        monthResetDate?: string;
        listingsLimit?: number;
      };
    };
  }>(`/admin/users/${userId}/listing-counter`, {
    method: 'PATCH',
    body,
    requiresAuth: true,
  });

/** Override a user's listing limit by hand. */
export const setUserListingLimit = (
  userId: string,
  { listingsLimit, sendNotification }: { listingsLimit: number; sendNotification?: boolean }
) =>
  apiRequest<{ success: boolean; message?: string; listingsLimit?: number }>(
    `/admin/subscriptions/listing-limit/${userId}`,
    {
      method: 'PATCH',
      body: { listingsLimit, reason: 'Admin manual override', sendNotification },
      requiresAuth: true,
    }
  );

/** Turn a user's subscription on, off or change its plan and dates by hand. */
export const manageUserSubscription = (userId: string, body: object) =>
  apiRequest(`/admin/subscriptions/manage/${userId}`, { method: 'PATCH', body, requiresAuth: true });
