import axios from 'axios';
import * as jwt from 'jsonwebtoken';
import { paymentLogger } from '../utils/logger';
import { verifyAppleJws } from '../modules/billing/infrastructure/appleJws';

/**
 * App Store Server API Service
 * Handles purchase validation and App Store Server Notifications v2
 */

interface AppStoreConfig {
  issuerId: string;
  keyId: string;
  privateKey: string;
  bundleId: string;
  environment: 'sandbox' | 'production';
}

interface AppStoreTransaction {
  transactionId: string;
  originalTransactionId: string;
  productId: string;
  purchaseDate: number;
  originalPurchaseDate: number;
  expiresDate?: number;
  revocationDate?: number;
  quantity: number;
  type: string;
  inAppOwnershipType: string;
  signedDate: number;
  environment: string;
  transactionReason?: string;
  storefront?: string;
  storefrontId?: string;
  price?: number;
  currency?: string;
}

class AppStoreService {
  readonly config: AppStoreConfig;
  private baseUrl: string;

  constructor(config: AppStoreConfig) {
    this.config = config;
    this.baseUrl =
      config.environment === 'production'
        ? 'https://api.storekit.itunes.apple.com'
        : 'https://api.storekit-sandbox.itunes.apple.com';
  }

  /**
   * Generate JWT token for App Store Server API authentication
   */
  private generateToken(): string {
    const now = Math.floor(Date.now() / 1000);

    const payload = {
      iss: this.config.issuerId,
      iat: now,
      exp: now + 3600, // 1 hour expiration
      aud: 'appstoreconnect-v1',
      bid: this.config.bundleId,
    };

    return jwt.sign(payload, this.config.privateKey, {
      algorithm: 'ES256',
      keyid: this.config.keyId,
    });
  }

  private async ask<T>(path: string): Promise<T> {
    try {
      const response = await axios.get<T>(`${this.baseUrl}${path}`, { headers: { Authorization: `Bearer ${this.generateToken()}` }, timeout: 15_000 });
      return response.data;
    } catch (error) {
      // The status only: the request itself carries our token.
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      paymentLogger.error(`App Store request failed with status ${status ?? 'none'}`);
      throw new Error('The App Store could not confirm this purchase');
    }
  }

  private read(signed: unknown): AppStoreTransaction {
    const transaction = verifyAppleJws<AppStoreTransaction & { bundleId?: string }>(signed);
    if (!transaction || transaction.bundleId !== this.config.bundleId) throw new Error('The App Store could not confirm this purchase');
    return transaction;
  }

  /**
   * Validate a transaction using App Store Server API
   */
  async validateTransaction(transactionId: string): Promise<AppStoreTransaction> {
    const { signedTransactionInfo } = await this.ask<{ signedTransactionInfo?: string }>(`/inApps/v1/transactions/${encodeURIComponent(transactionId)}`);
    return this.read(signedTransactionInfo);
  }

  /** The newest transaction of a subscription and whether it renews; null when the store knows none. */
  async latestTransaction(originalTransactionId: string): Promise<{ transaction: AppStoreTransaction; autoRenewing: boolean } | null> {
    interface Last { originalTransactionId?: string; signedTransactionInfo?: string; signedRenewalInfo?: string }
    const { data = [] } = await this.ask<{ data?: { lastTransactions?: Last[] }[] }>(`/inApps/v1/subscriptions/${encodeURIComponent(originalTransactionId)}`);
    const last = data.flatMap((group) => group.lastTransactions ?? []).find((one) => one.originalTransactionId === originalTransactionId);
    if (!last) return null;
    return { transaction: this.read(last.signedTransactionInfo), autoRenewing: verifyAppleJws<{ autoRenewStatus?: number }>(last.signedRenewalInfo)?.autoRenewStatus === 1 };
  }
}

// Export singleton instance (will be initialized with env vars)
let appStoreServiceInstance: AppStoreService | null = null;

export const initializeAppStoreService = (config: AppStoreConfig) => {
  appStoreServiceInstance = new AppStoreService(config);
  return appStoreServiceInstance;
};

export const getAppStoreService = (): AppStoreService => {
  if (!appStoreServiceInstance) {
    throw new Error('App Store Service not initialized. Call initializeAppStoreService first.');
  }
  return appStoreServiceInstance;
};

export default AppStoreService;
