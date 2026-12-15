/**
 * Blog feature: public API for other features.
 *
 * Import from here only (never from domain/, data/ or presentation/).
 * Pages are not exported here: each lazily loaded page has its own entry file
 * (`BlogPage.page.ts`, `ArticleManager.page.ts`) so it stays in its own chunk.
 */
export type {
  ArticleListItem, ArticleDetail, ArticleCategory, ArticleFilters, ArticlesResponse,
} from './domain/article';
export { ARTICLE_CATEGORIES } from './domain/article';
export type { NewsApiItem } from './data/articlesApi';
/** Query keys, for features that read or invalidate blog/news data. */
export { articleKeys } from './data/articleKeys';
export { useArticles } from './presentation/hooks/useArticles';

import { articlesApi } from './data/articlesApi';
/** Latest real-estate news (`GET /news`), for the home page. */
export const fetchLatestNews = (limit = 50) => articlesApi.news(limit);
