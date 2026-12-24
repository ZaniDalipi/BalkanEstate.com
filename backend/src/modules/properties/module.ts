/** properties: what the composition root wires up (routers, scheduled jobs, start-up tasks). */
export { propertyJobs } from './application/propertyJobs';
export { startPropertyStatsJob } from './application/computePropertyStatsJob';
export { ensurePropertySchemaSync, migratePropertySchema } from './application/migratePropertySchema';
export { setListingObservers } from './application/listingObservers';
export { setupPropertySocket } from './infrastructure/propertySocket';
export { getArchivedListingsAdmin } from './presentation/archivedListingController';
export { default as propertyRoutes } from './presentation/propertyRoutes';
export { default as salesHistoryRoutes } from './presentation/salesHistoryRoutes';
