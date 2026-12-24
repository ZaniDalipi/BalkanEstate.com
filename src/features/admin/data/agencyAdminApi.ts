/** Admin › Agencies: the agency table, edits and removal. */
import { apiRequest } from '@/src/infrastructure/api';
import type { Agency } from '@/src/shared/types/models';

export const getAdminAgencyPage = (params: URLSearchParams) =>
  apiRequest<{ agencies?: Agency[]; pagination?: { totalPages?: number; totalItems?: number } }>(
    `/admin/agencies?${params}`,
    { requiresAuth: true }
  );

export const updateAdminAgency = (id: string, body: object) =>
  apiRequest(`/admin/agencies/${id}`, { method: 'PATCH', body, requiresAuth: true });

export const deleteAdminAgency = (id: string) =>
  apiRequest(`/admin/agencies/${id}`, { method: 'DELETE', requiresAuth: true });
