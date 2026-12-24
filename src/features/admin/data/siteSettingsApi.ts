/** Admin › Site settings: types, requests and query keys. */
import { apiRequest, uploadRequest } from '@/src/infrastructure/api';

// ============================================================================
// Types
// ============================================================================

export interface SocialLinks {
  facebook: string;
  instagram: string;
  twitter: string;
  linkedin: string;
  youtube: string;
}

export interface EmailBrandColors {
  primary: string;
  primaryDark: string;
  accent: string;
  text: string;
  textMuted: string;
  background: string;
  backgroundAlt: string;
}

export interface EmailFooterLink {
  label: string;
  url: string;
}

export interface SiteSettings {
  _id: string;
  companyName: string;
  companyNameFormatted: string;
  logoUrl: string;
  logoPublicId?: string;
  faviconUrl: string;
  supportEmail: string;
  noReplyEmail: string;
  alertsEmail: string;
  inquiriesEmail: string;
  contactPhone: string;
  frontendUrl: string;
  backendUrl: string;
  socialLinks: SocialLinks;
  emailLogoUrl: string;
  emailLogoPublicId?: string;
  emailBrandColors: EmailBrandColors;
  emailBrandColorsDark: EmailBrandColors;
  emailFooterText: string;
  emailFooterLinks: EmailFooterLink[];
  siteTitle: string;
  siteDescription: string;
  lastModified: string;
  modifiedBy?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// API Functions
// ============================================================================

export async function getSiteSettings(): Promise<{ settings: SiteSettings }> {
  return apiRequest<{ settings: SiteSettings }>('/admin/site-settings', {
    requiresAuth: true,
  });
}

export async function updateSiteSettings(
  data: Partial<SiteSettings>
): Promise<{ message: string; settings: SiteSettings }> {
  return apiRequest<{ message: string; settings: SiteSettings }>('/admin/site-settings', {
    method: 'PATCH',
    body: data,
    requiresAuth: true,
  });
}

export async function resetSiteSettings(): Promise<{ message: string; settings: SiteSettings }> {
  return apiRequest<{ message: string; settings: SiteSettings }>('/admin/site-settings/reset', {
    method: 'POST',
    requiresAuth: true,
  });
}

export async function uploadSiteLogo(
  file: File
): Promise<{ message: string; settings: SiteSettings; uploadResult: { url: string; publicId: string } }> {
  const formData = new FormData();
  formData.append('logo', file);
  return uploadRequest<{ message: string; settings: SiteSettings; uploadResult: { url: string; publicId: string } }>(
    '/admin/site-settings/upload-logo',
    formData
  );
}

export async function uploadEmailLogo(
  file: File
): Promise<{ message: string; settings: SiteSettings; uploadResult: { url: string; publicId: string } }> {
  const formData = new FormData();
  formData.append('logo', file);
  return uploadRequest<{ message: string; settings: SiteSettings; uploadResult: { url: string; publicId: string } }>(
    '/admin/site-settings/upload-email-logo',
    formData
  );
}

// ============================================================================
// Query Keys
// ============================================================================

export const siteSettingsKeys = {
  all: ['site-settings'] as const,
  detail: () => [...siteSettingsKeys.all, 'detail'] as const,
};
