import { initializeAppStoreService } from '../../services/appStoreService';
import { initializeGooglePlayService } from '../../services/googlePlayService';
import { initializePushService } from '../../services/pushNotificationService';
import { serverLogger } from '../../infrastructure/logging/logger';

/** Sets up the external providers that have credentials; the others stay off. */
export const initializeProviders = (): void => {
  if (process.env.GOOGLE_PLAY_CLIENT_EMAIL && process.env.GOOGLE_PLAY_PRIVATE_KEY) {
    try {
      initializeGooglePlayService({
        clientEmail: process.env.GOOGLE_PLAY_CLIENT_EMAIL,
        privateKey: process.env.GOOGLE_PLAY_PRIVATE_KEY.replace(/\\n/g, '\n'),
        packageName: process.env.GOOGLE_PLAY_PACKAGE_NAME || 'com.balkanestate.app',
      });
      serverLogger.info('✅ Google Play Service initialized');
    } catch (error) {
      serverLogger.warn('⚠️  Google Play Service not initialized:', error);
    }
  }

  if (process.env.APP_STORE_ISSUER_ID && process.env.APP_STORE_KEY_ID && process.env.APP_STORE_PRIVATE_KEY) {
    try {
      initializeAppStoreService({
        issuerId: process.env.APP_STORE_ISSUER_ID,
        keyId: process.env.APP_STORE_KEY_ID,
        privateKey: process.env.APP_STORE_PRIVATE_KEY.replace(/\\n/g, '\n'),
        bundleId: process.env.APP_STORE_BUNDLE_ID || 'com.balkanestate.app',
        environment: (process.env.APP_STORE_ENVIRONMENT as 'sandbox' | 'production') || 'sandbox',
      });
      serverLogger.info('✅ App Store Service initialized');
    } catch (error) {
      serverLogger.warn('⚠️  App Store Service not initialized:', error);
    }
  }

  // Web push (VAPID setup)
  initializePushService();
};
