/** Admin › Email templates: types, requests and query keys. */
import { apiRequest } from '@/src/infrastructure/api';

// ============================================================================
// Types
// ============================================================================

export interface EmailVariable {
  name: string;
  description: string;
  required: boolean;
  example: string;
}

export interface EmailConfig {
  _id: string;
  key: string;
  name: string;
  description: string;
  category: 'transactional' | 'marketing' | 'alerts' | 'notifications' | 'reports';
  fromCategory: 'noreply' | 'alerts' | 'support' | 'inquiries';
  subject: string;
  preheaderText?: string;
  headerTitle: string;
  headerSubtitle?: string;
  headerGradient?: string;
  headerEmoji?: string;
  headerImageUrl?: string;
  bodyTemplate: string;
  showUnsubscribe: boolean;
  unsubscribeType?: string;
  footerReason?: string;
  ctaEnabled: boolean;
  ctaText?: string;
  ctaUrl?: string;
  variables: EmailVariable[];
  isActive: boolean;
  lastModified: string;
  modifiedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EmailConfigsResponse {
  configs: EmailConfig[];
  total: number;
  categoryStats: Record<string, number>;
}

export interface CategoryCount {
  _id: string;
  count: number;
  activeCount: number;
}

// ============================================================================
// API Functions
// ============================================================================

export async function getEmailConfigs(params?: {
  category?: string;
  isActive?: string;
  search?: string;
}): Promise<EmailConfigsResponse> {
  const searchParams = new URLSearchParams();
  if (params?.category) searchParams.append('category', params.category);
  if (params?.isActive) searchParams.append('isActive', params.isActive);
  if (params?.search) searchParams.append('search', params.search);

  const endpoint = `/admin/email-configs${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
  return apiRequest<EmailConfigsResponse>(endpoint, { requiresAuth: true });
}

export async function updateEmailConfig(
  key: string,
  data: Partial<EmailConfig>
): Promise<{ message: string; config: EmailConfig }> {
  return apiRequest<{ message: string; config: EmailConfig }>(`/admin/email-configs/${key}`, {
    method: 'PATCH',
    body: data,
    requiresAuth: true,
  });
}

export async function toggleEmailStatus(key: string): Promise<{ message: string; config: EmailConfig }> {
  return apiRequest<{ message: string; config: EmailConfig }>(`/admin/email-configs/${key}/toggle`, {
    method: 'POST',
    requiresAuth: true,
  });
}

export async function resetEmailConfig(key: string): Promise<{ message: string; config: EmailConfig }> {
  return apiRequest<{ message: string; config: EmailConfig }>(`/admin/email-configs/${key}/reset`, {
    method: 'POST',
    requiresAuth: true,
  });
}

export async function resetAllEmailConfigs(): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/admin/email-configs/reset-all`, {
    method: 'POST',
    requiresAuth: true,
  });
}

export async function sendTestEmail(
  key: string,
  data: { testEmail: string; testVariables?: Record<string, string> }
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/admin/email-configs/${key}/test`, {
    method: 'POST',
    body: data,
    requiresAuth: true,
  });
}

export async function previewEmail(
  key: string,
  data: { testVariables?: Record<string, string> }
): Promise<{ subject: string; html: string; preheaderText: string }> {
  return apiRequest<{ subject: string; html: string; preheaderText: string }>(
    `/admin/email-configs/${key}/preview`,
    {
      method: 'POST',
      body: data,
      requiresAuth: true,
    }
  );
}

// ============================================================================
// Query Keys
// ============================================================================

export const emailConfigKeys = {
  all: ['email-configs'] as const,
  list: (params?: { category?: string; isActive?: string; search?: string }) =>
    [...emailConfigKeys.all, 'list', params] as const,
  detail: (key: string) => [...emailConfigKeys.all, 'detail', key] as const,
  categories: () => [...emailConfigKeys.all, 'categories'] as const,
  preview: (key: string) => [...emailConfigKeys.all, 'preview', key] as const,
};

/** Add the email templates the database is missing. */
export const syncMissingEmailConfigs = () =>
  apiRequest<{ message: string; added: number; addedKeys?: string[]; total: number }>(
    '/admin/email-configs/sync-missing',
    { method: 'POST', requiresAuth: true }
  );
