/**
 * Admin article API (`/api/admin/articles…`). Signed-in requests through the
 * shared `httpClient`: bearer token, refresh on 401, CSRF header on writes.
 */
import { apiRequest, uploadRequest } from '@/src/infrastructure/api/httpClient';
import type { ArticleCategory, ArticleDetail, ArticleStatus } from '../domain/article';

export const ADMIN_PAGE_SIZE = 20;

export type AdminStatusFilter = 'all' | ArticleStatus;

/** A row of the admin article list. */
export interface AdminArticleRow {
  _id: string;
  title: string;
  category: string;
  country?: string;
  status: ArticleStatus;
  publishedAt?: string;
  viewCount: number;
  createdAt?: string;
}

export interface AdminArticlesPage {
  articles: AdminArticleRow[];
  pagination?: { page: number; limit: number; total: number; totalPages: number };
}

/** What the article form sends. */
export interface ArticlePayload {
  title: string;
  excerpt: string;
  content: string;
  category: ArticleCategory;
  tags: string[];
  country?: string;
  countryCode?: string;
  coverImageUrl?: string;
  coverImagePublicId?: string;
  coverImageFit: 'cover' | 'contain' | 'fill';
  status: ArticleStatus;
  isFeatured: boolean;
}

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
