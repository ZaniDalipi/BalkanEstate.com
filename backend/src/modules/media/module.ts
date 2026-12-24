/** media: what the composition root wires up (routers, start-up tasks). */
export { mediaJobs } from './application/mediaJobs';
export { startAutoMediaMigration } from './application/autoMigration';
export { default as fileRoutes } from './presentation/fileRoutes';
export { default as imageProxyRoutes } from './presentation/imageProxyRoutes';
