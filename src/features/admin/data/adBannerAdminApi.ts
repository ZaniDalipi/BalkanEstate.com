/** Admin › Ad banners (promo slots): list, image upload, save, delete, on/off. */
import { apiRequest, uploadRequest } from '@/src/infrastructure/api';

/** The banners, typed by the caller (the promo feature owns the banner type). */
export const getAdBanners = <Banner>() =>
  apiRequest<{ banners: Banner[] }>('/admin/promo-slots', { requiresAuth: true });

export const uploadAdBannerImage = (form: FormData) =>
  uploadRequest<{ url: string; publicId: string }>('/admin/promo-slots/upload-image', form);

/** Create a banner, or update it when `id` is given. */
export const saveAdBanner = (id: string | undefined, body: object) =>
  apiRequest(id ? `/admin/promo-slots/${id}` : '/admin/promo-slots', {
    method: id ? 'PATCH' : 'POST',
    body,
    requiresAuth: true,
  });

export const deleteAdBanner = (id: string) =>
  apiRequest(`/admin/promo-slots/${id}`, { method: 'DELETE', requiresAuth: true });

export const setAdBannerActive = (id: string, isActive: boolean) =>
  apiRequest(`/admin/promo-slots/${id}`, { method: 'PATCH', body: { isActive }, requiresAuth: true });
