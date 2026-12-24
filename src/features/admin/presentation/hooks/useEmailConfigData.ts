/**
 * Email Configuration Data Hooks - Reactive data management using React Query
 *
 * Manages email templates and configurations for the admin panel
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { syncMissingEmailConfigs, getEmailConfigs, updateEmailConfig, toggleEmailStatus, resetEmailConfig, resetAllEmailConfigs, sendTestEmail, previewEmail, emailConfigKeys } from '../../data/emailConfigApi';
import type { EmailConfig } from '../../data/emailConfigApi';
export type { EmailVariable, EmailConfig, EmailConfigsResponse, CategoryCount } from '../../data/emailConfigApi';

// ============================================================================
// Hooks
// ============================================================================

/**
 * useEmailConfigs - Fetches all email configurations with optional filters
 */
export function useEmailConfigs(params?: {
  category?: string;
  isActive?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: emailConfigKeys.list(params),
    queryFn: () => getEmailConfigs(params),
    staleTime: 30 * 1000, // 30 seconds
    gcTime: 5 * 60 * 1000, // 5 minutes
  });
}

/**
 * useUpdateEmailConfig - Mutation to update an email configuration
 */
export function useUpdateEmailConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ key, data }: { key: string; data: Partial<EmailConfig> }) =>
      updateEmailConfig(key, data),
    onSuccess: (_, { key }) => {
      queryClient.invalidateQueries({ queryKey: emailConfigKeys.all });
      queryClient.invalidateQueries({ queryKey: emailConfigKeys.detail(key) });
    },
  });
}

/**
 * useToggleEmailStatus - Mutation to toggle email active/inactive status
 */
export function useToggleEmailStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (key: string) => toggleEmailStatus(key),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailConfigKeys.all });
    },
  });
}

/**
 * useResetEmailConfig - Mutation to reset a single email to defaults
 */
export function useResetEmailConfig() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (key: string) => resetEmailConfig(key),
    onSuccess: (_, key) => {
      queryClient.invalidateQueries({ queryKey: emailConfigKeys.all });
      queryClient.invalidateQueries({ queryKey: emailConfigKeys.detail(key) });
    },
  });
}

/**
 * useResetAllEmailConfigs - Mutation to reset all emails to defaults
 */
export function useResetAllEmailConfigs() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: resetAllEmailConfigs,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailConfigKeys.all });
    },
  });
}

/**
 * useSyncMissingEmailConfigs - Mutation to add any missing email templates
 */
export function useSyncMissingEmailConfigs() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: syncMissingEmailConfigs,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: emailConfigKeys.all });
    },
  });
}

/**
 * useSendTestEmail - Mutation to send a test email
 */
export function useSendTestEmail() {
  return useMutation({
    mutationFn: ({
      key,
      testEmail,
      testVariables,
    }: {
      key: string;
      testEmail: string;
      testVariables?: Record<string, string>;
    }) => sendTestEmail(key, { testEmail, testVariables }),
  });
}

/**
 * usePreviewEmail - Mutation to preview email HTML
 */
export function usePreviewEmail() {
  return useMutation({
    mutationFn: ({
      key,
      testVariables,
    }: {
      key: string;
      testVariables?: Record<string, string>;
    }) => previewEmail(key, { testVariables }),
  });
}
