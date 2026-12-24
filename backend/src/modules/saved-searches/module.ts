/** saved-searches: what the composition root wires up (routers, scheduled jobs, start-up tasks). */
export { savedSearchJobs } from './application/savedSearchJobs';
export {
  processInstantAlertsForProperty,
  processInstantPriceDropForProperty,
} from './application/propertyAlertsJob';
export { default as savedSearchRoutes } from './presentation/savedSearchRoutes';
