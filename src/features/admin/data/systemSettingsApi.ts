/** Admin › System settings: read, save (after the admin re-enters their password) and reset. */
import { apiRequest } from '@/src/infrastructure/api';
import type { SystemSettingsData } from '../domain/systemSettings';

export const getSystemSettings = () =>
  apiRequest<{ settings: SystemSettingsData }>('/admin/system-settings', { requiresAuth: true });

/** Check the signed-in admin's password before a sensitive change. */
export const verifyPassword = (password: string) =>
  apiRequest('/auth/verify-password', { method: 'POST', body: { password }, requiresAuth: true });

export const saveSystemSettings = (settings: SystemSettingsData) =>
  apiRequest('/admin/system-settings', { method: 'PATCH', body: settings, requiresAuth: true });

export const resetSystemSettings = () =>
  apiRequest<{ settings: SystemSettingsData }>('/admin/system-settings/reset', { method: 'POST', requiresAuth: true });
