/** seo: HTTP and realtime entry points, for the composition root only. */
export {
  agencyPageOgMiddleware,
  agentPageOgMiddleware,
  blogArticleOgMiddleware,
  propertyPageOgMiddleware,
} from './presentation/ogController';
export { default as ogRoutes } from './presentation/ogRoutes';
export { default as sitemapRoutes } from './presentation/sitemapRoutes';
