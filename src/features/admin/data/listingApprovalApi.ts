/** Admin › Properties and the luxury villa approval queue. */
import { apiRequest } from '@/src/infrastructure/api';
import type { VillaRow } from '../domain/villaApproval';

export const getAdminProperties = async (params?: {
  page?: number;
  limit?: number;
  status?: string;
}): Promise<unknown> => {
  const queryParams = new URLSearchParams();
  if (params?.page) queryParams.append('page', String(params.page));
  if (params?.limit) queryParams.append('limit', String(params.limit));
  if (params?.status) queryParams.append('status', params.status);

  return apiRequest(`/admin/properties?${queryParams.toString()}`, {
    requiresAuth: true,
  });
};

export const approveProperty = async (propertyId: string): Promise<unknown> => {
  return apiRequest(`/admin/properties/${propertyId}/approve`, {
    method: 'PUT',
    requiresAuth: true,
  });
};

export const rejectProperty = async (propertyId: string, reason?: string): Promise<unknown> => {
  return apiRequest(`/admin/properties/${propertyId}/reject`, {
    method: 'PUT',
    body: { reason },
    requiresAuth: true,
  });
};

// --- Luxury villa approval queue ---

export type VillaApprovalStatus = 'pending' | 'approved' | 'rejected';

export const getVillaApprovals = async (
  status: VillaApprovalStatus = 'pending'
): Promise<{ count: number; status: string; villas: VillaRow[]; hasMore?: boolean }> => {
  return apiRequest(`/admin/villa-approvals?status=${status}`, {
    requiresAuth: true,
  });
};

export const approveVilla = async (villaId: string): Promise<unknown> => {
  return apiRequest(`/admin/villa-approvals/${villaId}/approve`, {
    method: 'POST',
    requiresAuth: true,
  });
};

export const rejectVilla = async (villaId: string, reason?: string): Promise<unknown> => {
  return apiRequest(`/admin/villa-approvals/${villaId}/reject`, {
    method: 'POST',
    body: { reason },
    requiresAuth: true,
  });
};
