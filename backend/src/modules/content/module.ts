/** content: HTTP and realtime entry points, for the composition root only. */
export { articleRouter, newsRouter, adminContentRouter } from './presentation/contentRoutes';
export { default as siteContentRoutes } from './presentation/siteContentRoutes';
export { default as testimonialRoutes } from './presentation/testimonialRoutes';
export { createContent, deleteContent, getAllContent, updateContent } from './presentation/siteContentController';
