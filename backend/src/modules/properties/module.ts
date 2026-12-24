/** properties: what the composition root wires up (routers, scheduled jobs, start-up tasks). */
export { startPropertyStatsJob, stopPropertyStatsJob } from './application/computePropertyStatsJob';
export { setListingObservers } from './application/listingObservers';
export { processExpiredRentals } from './application/rentalExpiryJob';
export { setupPropertySocket } from './infrastructure/propertySocket';
export { getArchivedListingsAdmin } from './presentation/archivedListingController';
export { default as propertyRoutes } from './presentation/propertyRoutes';
export { default as salesHistoryRoutes } from './presentation/salesHistoryRoutes';
