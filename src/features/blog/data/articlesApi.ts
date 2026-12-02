/**
 * Public blog and news API. Every call goes through the shared `httpClient`
 * (same base URL as before; CSRF header on the view counter).
 */
import { apiRequest } from '@/src/infrastructure/api/httpClient';
import type { ArticleDetail, ArticleFacet, ArticleFilters, ArticlesResponse } from '../domain/article';
import { articleQueryString } from '../domain/articleQuery';

/** A news item as `/news` returns it. */
export interface NewsApiItem {
  id?: string;
  _id?: string;
  title: string;
  excerpt: string;
  country: string;
  countryCode: string;
  source: string;
  sourceUrl: string;
  coverImageUrl?: string;
  category: string;
  publishedAt: string;
}

export const articlesApi = {
  list: (filters: ArticleFilters, signal?: AbortSignal) =>
    apiRequest<ArticlesResponse>(`/articles?${articleQueryString(filters)}`, { signal }),

  get: (slug: string, signal?: AbortSignal) =>
    apiRequest<{ article: ArticleDetail }>(`/articles/${encodeURIComponent(slug)}`, { signal }),

  categories: (signal?: AbortSignal) =>
    apiRequest<{ categories: ArticleFacet[] }>('/articles/categories', { signal }),

  countries: (signal?: AbortSignal) =>
    apiRequest<{ countries: ArticleFacet[] }>('/articles/countries', { signal }),

  /** Popular tags; a failed request just means no tag list. */
  async popularTags(signal?: AbortSignal): Promise<{ tags: string[] }> {
    try {
      return await apiRequest<{ tags: string[] }>('/articles/tags', { signal });
    } catch {
      return { tags: [] };
    }
  },

  /** Count one view of a published article (the server ignores anything else). */
  recordView: (slug: string) =>
    apiRequest<void>(`/articles/${encodeURIComponent(slug)}/view`, { method: 'POST' }),

  /** Latest real-estate news for the home page. */
  news: (limit = 50) => apiRequest<{ articles?: NewsApiItem[] }>(`/news?limit=${limit}`),
};
