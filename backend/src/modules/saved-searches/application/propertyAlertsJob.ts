import { processNewListingAlerts } from './newListingAlerts';
import { processPriceDropAlerts } from './priceDropAlerts';

export async function runPropertyAlertJobs(): Promise<void> {
  await processNewListingAlerts('instant');
  await processPriceDropAlerts();
}
