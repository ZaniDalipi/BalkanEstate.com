import { reconcileStores } from './reconcileStores';
import { cronLogger } from '../../../infrastructure/logging/logger';

const ONE_DAY = 24 * 60 * 60 * 1000;

const run = async (): Promise<void> => {
  try {
    const { checked, changed, failed } = await reconcileStores();
    cronLogger.info(`Store reconciliation: ${checked} checked, ${changed} changed, ${failed} failed`);
  } catch (error) {
    cronLogger.error('Store reconciliation failed:', error);
  }
};

/** Compares mobile subscriptions with their stores at the start and then once a day. */
export const scheduleReconciliation = (): void => {
  void run();
  setInterval(() => void run(), ONE_DAY);
};
