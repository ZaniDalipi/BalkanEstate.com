
import { google } from 'googleapis';
import { paymentLogger } from '../../../infrastructure/logging/logger';

/**
 * Google Play Developer API Service
 * Handles purchase token validation and subscription management
 */

interface GooglePlayConfig {
  clientEmail: string;
  privateKey: string;
  packageName: string;
}

interface GooglePlayPurchase {
  kind: string;
  purchaseTimeMillis: string;
  purchaseState: number;
  consumptionState: number;
  developerPayload?: string;
  orderId: string;
  purchaseType?: number;
  acknowledgementState: number;
  autoRenewing: boolean;
  expiryTimeMillis: string;
  startTimeMillis: string;
  cancelReason?: number;
  userCancellationTimeMillis?: string;
  cancelSurveyResult?: any;
  priceAmountMicros: string;
  priceCurrencyCode: string;
  countryCode?: string;
  paymentState?: number; // 0 = pending, 1 = received, 2 = free trial, 3 = pending change
}

class GooglePlayService {
  private auth: any;
  private androidPublisher: any;
  readonly packageName: string;

  constructor(config: GooglePlayConfig) {
    this.packageName = config.packageName;

    // Initialize Google Auth
    this.auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: config.clientEmail,
        private_key: config.privateKey,
      },
      scopes: ['https://www.googleapis.com/auth/androidpublisher'],
    });

    this.androidPublisher = google.androidpublisher({
      version: 'v3',
      auth: this.auth,
    });
  }

  /**
   * Validate a subscription purchase token
   */
  async validateSubscription(
    productId: string,
    purchaseToken: string
  ): Promise<GooglePlayPurchase> {
    try {
      const response = await this.androidPublisher.purchases.subscriptions.get({
        packageName: this.packageName,
        subscriptionId: productId,
        token: purchaseToken,
      });

      return response.data as GooglePlayPurchase;
    } catch (error: any) {
      paymentLogger.error(`Google Play validation failed with status ${error?.code ?? 'none'}`);
      throw new Error('Failed to validate Google Play purchase');
    }
  }

  /**
   * Acknowledge a purchase (required within 3 days)
   */
  async acknowledgePurchase(productId: string, purchaseToken: string): Promise<void> {
    try {
      await this.androidPublisher.purchases.subscriptions.acknowledge({
        packageName: this.packageName,
        subscriptionId: productId,
        token: purchaseToken,
      });

      paymentLogger.info(`Acknowledged Google Play purchase`);
    } catch (error: any) {
      paymentLogger.error(`Google Play acknowledge failed with status ${error?.code ?? 'none'}`);
      throw new Error('Failed to acknowledge purchase');
    }
  }

  /**
   * Cancel a subscription
   */
  async cancelSubscription(productId: string, purchaseToken: string): Promise<void> {
    try {
      await this.androidPublisher.purchases.subscriptions.cancel({
        packageName: this.packageName,
        subscriptionId: productId,
        token: purchaseToken,
      });

      paymentLogger.info(`Cancelled Google Play subscription`);
    } catch (error: any) {
      paymentLogger.error(`Google Play cancel failed with status ${error?.code ?? 'none'}`);
      throw new Error('Failed to cancel subscription');
    }
  }

  /**
   * Refund a subscription
   */
  async refundSubscription(productId: string, purchaseToken: string): Promise<void> {
    try {
      await this.androidPublisher.purchases.subscriptions.refund({
        packageName: this.packageName,
        subscriptionId: productId,
        token: purchaseToken,
      });

      paymentLogger.info(`Refunded Google Play subscription`);
    } catch (error: any) {
      paymentLogger.error(`Google Play refund failed with status ${error?.code ?? 'none'}`);
      throw new Error('Failed to refund subscription');
    }
  }
}

// Export singleton instance (will be initialized with env vars)
let googlePlayServiceInstance: GooglePlayService | null = null;

export const initializeGooglePlayService = (config: GooglePlayConfig) => {
  googlePlayServiceInstance = new GooglePlayService(config);
  return googlePlayServiceInstance;
};

export const getGooglePlayService = (): GooglePlayService => {
  if (!googlePlayServiceInstance) {
    throw new Error('Google Play Service not initialized. Call initializeGooglePlayService first.');
  }
  return googlePlayServiceInstance;
};

export default GooglePlayService;
