import type { ArticleFilters } from '../domain/article';

/**
 * Query keys of the blog feature. The public keys are exactly the ones used
 * before the Phase 2 move, so cached data and any invalidation keep working.
 */
export const articleKeys = {
  /** `['articles', { category, country, tag, page, limit, search }]` */
  list: (filters: Required<Pick<ArticleFilters, 'page' | 'limit'>> & ArticleFilters) =>
    ['articles', {
      category: filters.category,
      country: filters.country,
      tag: filters.tag,
      page: filters.page,
      limit: filters.limit,
      search: filters.search,
    }] as const,
  detail: (slug: string | null) => ['article', slug] as const,
  categories: () => ['article-categories'] as const,
  countries: () => ['article-countries'] as const,
  popularTags: () => ['article-popular-tags'] as const,
  /** Home-page news strip. */
  news: () => ['realEstateNews'] as const,
  /** Admin article manager (new in Phase 2; the manager used no cache before). */
  adminList: (page: number, status: string) => ['admin-articles', { page, status }] as const,
  adminAll: () => ['admin-articles'] as const,
  adminDetail: (id: string) => ['admin-article', id] as const,
};
