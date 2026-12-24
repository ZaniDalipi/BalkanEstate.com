/**
 * Site Settings Data Hooks - Reactive data management using React Query
 *
 * Manages global site settings for the admin panel
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getSiteSettings, updateSiteSettings, resetSiteSettings, uploadSiteLogo, uploadEmailLogo, siteSettingsKeys } from '../../data/siteSettingsApi';
import type { SiteSettings } from '../../data/siteSettingsApi';
export type { SocialLinks, EmailBrandColors, EmailFooterLink, SiteSettings } from '../../data/siteSettingsApi';

// ============================================================================
// Hooks
// ============================================================================

/**
 * useSiteSettings - Fetches the global site settings
 */
export function useSiteSettings() {
  return useQuery({
    queryKey: siteSettingsKeys.detail(),
    queryFn: getSiteSettings,
    staleTime: 60 * 1000, // 1 minute
    gcTime: 10 * 60 * 1000, // 10 minutes
  });
}

/**
 * useUpdateSiteSettings - Mutation to update site settings
 */
export function useUpdateSiteSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<SiteSettings>) => updateSiteSettings(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: siteSettingsKeys.all });
    },
  });
}

/**
 * useResetSiteSettings - Mutation to reset site settings to defaults
 */
export function useResetSiteSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: resetSiteSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: siteSettingsKeys.all });
    },
  });
}

/**
 * useUploadSiteLogo - Mutation to upload site logo image
 */
export function useUploadSiteLogo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => uploadSiteLogo(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: siteSettingsKeys.all });
    },
  });
}

/**
 * useUploadEmailLogo - Mutation to upload email logo image
 */
export function useUploadEmailLogo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => uploadEmailLogo(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: siteSettingsKeys.all });
    },
  });
}
