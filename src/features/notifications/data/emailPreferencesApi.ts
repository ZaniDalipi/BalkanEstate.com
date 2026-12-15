import { apiRequest } from '@/src/infrastructure/api';
import type { EmailPreferences } from '../domain/emailPreferences';

export const fetchEmailPreferences = async (): Promise<EmailPreferences> =>
  (await apiRequest<{ emailPreferences: EmailPreferences }>('/auth/email-preferences', { requiresAuth: true })).emailPreferences;

/** Saves all switches at once; throws on failure so the caller can roll back. */
export const saveEmailPreferences = async (prefs: EmailPreferences): Promise<void> => {
  await apiRequest('/auth/email-preferences', { method: 'PUT', body: prefs, requiresAuth: true });
};
