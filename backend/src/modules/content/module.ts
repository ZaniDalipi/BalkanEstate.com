/** content: what the composition root wires up (routers, scheduled jobs, start-up tasks). */
export { cleanupOldNews, fetchAndStoreNews } from './application/newsIngestion';
export { adminContentRouter, articleRouter, newsRouter } from './presentation/contentRoutes';
export {
  createContent,
  deleteContent,
  getAllContent,
  updateContent,
} from './presentation/siteContentController';
export { default as siteContentRoutes } from './presentation/siteContentRoutes';
export { default as testimonialRoutes } from './presentation/testimonialRoutes';
