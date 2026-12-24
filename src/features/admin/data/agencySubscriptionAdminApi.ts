/** Admin › Agencies: turn an agency subscription on or off by hand. */
import { apiRequest } from '@/src/infrastructure/api';

export const activateAgencySubscription = async (
  agencyId: string,
  data: { durationDays: number; reason?: string }
): Promise<{ success: boolean; message: string }> => {
  return apiRequest(`/admin/agencies/${agencyId}/subscription/activate`, {
    method: 'POST',
    body: data,
    requiresAuth: true,
  });
};

export const deactivateAgencySubscription = async (
  agencyId: string,
  data: { reason?: string; immediate?: boolean }
): Promise<{ success: boolean; message: string }> => {
  return apiRequest(`/admin/agencies/${agencyId}/subscription/deactivate`, {
    method: 'POST',
    body: data,
    requiresAuth: true,
  });
};

/** Override an agency's listing limit by hand. */
export const setAgencyListingLimit = (agencyId: string, listingsLimit: number) =>
  apiRequest<{ message?: string }>(`/admin/agencies/${agencyId}/listing-limit`, {
    method: 'PATCH',
    body: { listingsLimit, reason: 'Admin manual override' },
    requiresAuth: true,
  });
