/**
 * Admin article API (`/api/admin/articles…`). Signed-in requests through the
 * shared `httpClient`: bearer token, refresh on 401, CSRF header on writes.
 */
import { apiRequest, uploadRequest } from '@/src/infrastructure/api/httpClient';
import type { ArticleDetail, ArticleStatus } from '../domain/article';
import type { AdminArticleRowDTO, AdminArticlesPageDTO, ArticlePayloadDTO } from '@/backend/src/contracts/content';

export const ADMIN_PAGE_SIZE = 20;

export type AdminStatusFilter = 'all' | ArticleStatus;

// The admin API's shapes, from the API contract.
/** A row of the admin article list. */
export type AdminArticleRow = AdminArticleRowDTO;
export type AdminArticlesPage = AdminArticlesPageDTO;
/** What the article form sends. */
export type ArticlePayload = ArticlePayloadDTO;

const auth = { requiresAuth: true } as const;

/** `page=…&limit=20[&status=…]`, in that order. */
export const adminListQuery = (page: number, status: AdminStatusFilter): string => {
  const qs = new URLSearchParams({ page: String(page), limit: String(ADMIN_PAGE_SIZE) });
  if (status !== 'all') qs.set('status', status);
  return qs.toString();
};

export const adminArticlesApi = {
  list: (page: number, status: AdminStatusFilter, signal?: AbortSignal) =>
    apiRequest<AdminArticlesPage>(`/admin/articles?${adminListQuery(page, status)}`, { ...auth, signal }),

  get: (id: string, signal?: AbortSignal) =>
    apiRequest<{ article: ArticleDetail & { coverImagePublicId?: string } }>(`/admin/articles/${id}`, { ...auth, signal }),

  /** Create when `id` is null, otherwise update. */
  save: (id: string | null, payload: ArticlePayload) =>
    apiRequest<{ article: ArticleDetail }>(id ? `/admin/articles/${id}` : '/admin/articles', {
      ...auth, method: id ? 'PATCH' : 'POST', body: payload,
    }),

  togglePublish: (id: string) =>
    apiRequest<{ article: ArticleDetail }>(`/admin/articles/${id}/publish`, { ...auth, method: 'PATCH' }),

  remove: (id: string) =>
    apiRequest<{ message: string }>(`/admin/articles/${id}`, { ...auth, method: 'DELETE' }),

  /** Upload an image for the body or the cover; returns its URL and storage id. */
  uploadImage: (file: Blob, filename?: string) => {
    const form = new FormData();
    if (filename) form.append('image', file, filename);
    else form.append('image', file);
    return uploadRequest<{ url: string; publicId: string }>('/admin/articles/upload-image', form);
  },
};
