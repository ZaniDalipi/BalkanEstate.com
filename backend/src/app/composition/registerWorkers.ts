import { startTrialManagementJob } from '../../jobs/trialManagementJob';
import { startCityMarketDataUpdateJob } from '../../jobs/updateCityMarketData';
import { cleanupAllExpiredTokens } from '../../services/refreshTokenService';
import { serverLogger } from '../../infrastructure/logging/logger';
import { startMonthlyResetWorker } from '../../workers/monthlyResetWorker';
import { startPromotionRefreshWorker } from '../../workers/promotionRefreshWorker';
import { scheduleReconciliation } from '../../workers/reconciliationWorker';
import { scheduleExpirationWorker } from '../../workers/subscriptionExpirationWorker';

/** Workers that start with the process. The cron jobs start once the port is open. */
export const registerWorkers = (): void => {
  if (process.env.ENABLE_RECONCILIATION === 'true') {
    scheduleReconciliation();
    serverLogger.info('✅ Reconciliation worker started');
  }

  // Always enabled for security
  scheduleExpirationWorker();
  serverLogger.info('✅ Subscription expiration worker started');

  // Highlight tier auto-refresh and expired promotion cleanup
  startPromotionRefreshWorker();
  serverLogger.info('✅ Promotion refresh worker started');

  // Agent trial reminders and expirations; the expired refresh tokens are cleared with it
  startTrialManagementJob(cleanupAllExpiredTokens);
  serverLogger.info('✅ Trial management job started');

  // Biweekly updates on 1st and 15th
  startCityMarketDataUpdateJob();
  serverLogger.info('✅ City market data update job started (biweekly)');

  // 1st of each month at 00:00 UTC
  startMonthlyResetWorker();
  serverLogger.info('✅ Monthly listing counter reset worker started');
};
