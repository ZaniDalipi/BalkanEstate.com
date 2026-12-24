/** saved-searches: what the composition root wires up (routers, scheduled jobs, start-up tasks). */
export { sendHotHourRecommendations } from './application/proBuyerEmailService';
export {
  processInstantAlertsForProperty,
  processInstantPriceDropForProperty,
  processNewListingAlerts,
  processPriceDropAlerts,
} from './application/propertyAlertsJob';
export { default as savedSearchRoutes } from './presentation/savedSearchRoutes';
