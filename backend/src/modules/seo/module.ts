/** seo: HTTP and realtime entry points, for the composition root only. */
export { blogArticleOgMiddleware } from './presentation/articleOgController';
export { propertyPageOgMiddleware } from './presentation/ogController';
export { agencyPageOgMiddleware, agentPageOgMiddleware } from './presentation/profileOgController';
export { default as ogRoutes } from './presentation/ogRoutes';
export { default as sitemapRoutes } from './presentation/sitemapRoutes';
