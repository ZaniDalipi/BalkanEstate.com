/** Admin › How it works: the site-content items (videos, guides, FAQs, features). */
import { apiRequest } from '@/src/infrastructure/api';
import type { SiteContent } from '../domain/siteContent';

export const getSiteContent = () =>
  apiRequest<SiteContent[]>('/admin/site-content', { requiresAuth: true });

/** Create an item, or update it when `id` is given. */
export const saveSiteContent = (id: string | undefined, body: object) =>
  apiRequest(id ? `/admin/site-content/${id}` : '/admin/site-content', {
    method: id ? 'PATCH' : 'POST',
    body,
    requiresAuth: true,
  });

export const deleteSiteContent = (id: string) =>
  apiRequest(`/admin/site-content/${id}`, { method: 'DELETE', requiresAuth: true });

export const setSiteContentActive = (id: string, isActive: boolean) =>
  apiRequest(`/admin/site-content/${id}`, { method: 'PATCH', body: { isActive }, requiresAuth: true });
