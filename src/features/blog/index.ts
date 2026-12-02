/**
 * Blog feature: public API.
 *
 * Batch 1 boundary: re-exports the current modules so other features, the
 * router and tests depend on this file before the internals move.
 */
export { default as BlogPage } from './components/BlogPage';
export { useArticles } from './hooks/useArticles';
export type { ArticleListItem, ArticleCategory } from './types/article.types';
export { default as ArticleManager } from '../admin/components/ArticleManager';
