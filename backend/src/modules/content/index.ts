/**
 * Content module (blog articles + real-estate news): public API.
 *
 * Other code imports from here only, never from the module's folders.
 *   articleRouter        → mount at /api/articles
 *   newsRouter           → mount at /api/news
 *   adminContentRouter   → mount inside the admin router (/api/admin)
 *   fetchAndStoreNews,
 *   cleanupOldNews       → scheduled jobs (cron/index.ts)
 */
export { articleRouter, newsRouter, adminContentRouter } from './presentation/contentRoutes';
export { fetchAndStoreNews, cleanupOldNews } from './application/newsIngestion';
