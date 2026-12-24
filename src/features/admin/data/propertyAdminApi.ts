/** Admin › Properties: the listing table, edits, promotion and removal. */
import { apiRequest } from '@/src/infrastructure/api';
import type { Property } from '../domain/adminProperty';

export const getAdminPropertyPage = (params: URLSearchParams) =>
  apiRequest<{ properties?: Property[]; pagination?: { totalPages?: number; totalItems?: number } }>(
    `/admin/properties?${params}`,
    { requiresAuth: true }
  );

export const updateAdminProperty = (id: string, body: object) =>
  apiRequest(`/admin/properties/${id}`, { method: 'PATCH', body, requiresAuth: true });

export const deleteAdminProperty = (id: string) =>
  apiRequest(`/admin/properties/${id}`, { method: 'DELETE', requiresAuth: true });
