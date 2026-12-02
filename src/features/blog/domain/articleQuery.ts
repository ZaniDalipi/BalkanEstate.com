import type { ArticleFilters } from './article';

/** The page size the blog list uses. */
export const BLOG_PAGE_SIZE = 12;

/**
 * Query string for `GET /articles`. Page ≥ 1, limit 1–50 (default 12),
 * search trimmed and left out when blank. Parameter order is stable so the
 * same filters always give the same URL.
 */
export function articleQueryString(filters: ArticleFilters = {}): string {
  const { category, country, tag, page = 1, limit = BLOG_PAGE_SIZE, search } = filters;
  const params = new URLSearchParams();
  if (category) params.append('category', category);
  if (country) params.append('country', country);
  if (tag) params.append('tag', tag);
  params.append('page', String(Math.max(1, page)));
  params.append('limit', String(Math.min(50, Math.max(1, limit))));
  if (search?.trim()) params.append('search', search.trim());
  return params.toString();
}

/** Related reading: other articles of the list, at most `max`. */
export const relatedArticles = <T extends { slug: string }>(articles: T[], currentSlug: string, max = 2): T[] =>
  articles.filter(a => a.slug !== currentSlug).slice(0, max);

/** Session key that marks an article's view as already counted. */
export const viewedKey = (slug: string): string => `viewed_${slug}`;
