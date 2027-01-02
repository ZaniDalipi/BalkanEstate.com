/**
 * PaySera Payment Service
 *
 * Handles payment processing for non-EU Balkan countries:
 * - Serbia (RS)
 * - Albania (AL)
 * - Bosnia and Herzegovina (BA)
 * - North Macedonia (MK)
 * - Montenegro (ME)
 * - Kosovo (XK)
 *
 * PaySera API Documentation: https://developers.paysera.com/
 */

import crypto from 'crypto';
import { paymentLogger } from '../../../infrastructure/logging/logger';
import { buildFrontendRedirectUrl } from '../../../shared/utils/redirectValidation';

// PaySera API endpoints
const PAYSERA_API_URL = process.env.NODE_ENV === 'production'
  ? 'https://bank.paysera.com/pay/'
  : 'https://sandbox.paysera.com/pay/';

const PAYSERA_API_VERSION = '1.6';

export interface PayseraConfig {
  projectId: string;
  signPassword: string;
  acceptUrl: string;
  cancelUrl: string;
  callbackUrl: string;
}

/**
 * Paysera payment method identifiers.
 * Google Pay and Apple Pay are available through Paysera's checkout gateway
 * when card payments are enabled — the checkout page auto-detects device
 * capabilities and shows the appropriate wallet buttons.
 */
export type PayseraPaymentMethod =
  | 'card'
  | 'google_pay'
  | 'apple_pay'
  | 'wallet'
  | 'bank'
  | 'all';

export interface PayseraPaymentRequest {
  orderId: string;
  amount: number; // Amount in cents
  currency: string;
  country: string;
  description: string;
  email: string;
  userId: string;
  productId: string;
  planName: string;
  planInterval: string;
  firstName?: string;
  lastName?: string;
  language?: string;
  /** Preferred payment method — filters checkout to show only this type */
  paymentMethod?: PayseraPaymentMethod;
  /** Discount code applied to `amount`, carried in the signed metadata */
  discountCode?: string;
}

export interface PayseraPaymentResponse {
  success: boolean;
  paymentUrl?: string;
  orderId?: string;
  error?: string;
}

export interface PayseraCallbackData {
  projectid: string;
  orderid: string;
  payamount: number;
  paycurrency: string;
  status: number; // 0 = not executed, 1 = executed, 2 = accepted but not executed, 3 = additional info needed
  requestid: string;
  test: number;
  payment: string;
  country: string;
  paytext?: string;
  name?: string;
  surename?: string;
  payer?: string;
}

/**
 * PaySera Payment Service Class
 */
class PayseraService {
  private config: PayseraConfig;

  constructor() {
    this.config = {
      projectId: process.env.PAYSERA_PROJECT_ID || '',
      signPassword: process.env.PAYSERA_SIGN_PASSWORD || '',
      acceptUrl: buildFrontendRedirectUrl('/payment/success'),
      cancelUrl: buildFrontendRedirectUrl('/payment/cancel'),
      callbackUrl: `${process.env.BACKEND_URL || 'http://localhost:5001'}/api/payments/paysera/webhook`,
    };
  }

  /**
   * Encode data to base64 URL-safe format (PaySera requirement)
   */
  private base64UrlEncode(data: string): string {
    return Buffer.from(data)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_');
  }

  /**
   * Decode base64 URL-safe format
   */
  private base64UrlDecode(data: string): string {
    const base64 = data.replace(/-/g, '+').replace(/_/g, '/');
    return Buffer.from(base64, 'base64').toString('utf-8');
  }

  /**
   * Generate MD5 signature for PaySera request
   */
  private generateSignature(encodedData: string): string {
    return crypto
      .createHash('md5')
      .update(encodedData + this.config.signPassword)
      .digest('hex');
  }

  /**
   * Verify callback signature from PaySera
   */
  public verifySignature(data: string, ss1: string): boolean {
    if (!this.config.signPassword || !/^[a-f0-9]{32}$/i.test(ss1)) return false;
    const expectedSignature = this.generateSignature(data);
    // Use constant-time comparison to prevent timing attacks.
    // Simple === leaks information about how many bytes match,
    // allowing attackers to brute-force the signature byte by byte.
    if (expectedSignature.length !== ss1.length) return false;
    return crypto.timingSafeEqual(
      Buffer.from(expectedSignature, 'hex'),
      Buffer.from(ss1, 'hex'),
    );
  }

  /**
   * Create a payment URL for PaySera checkout
   */
  public async createPayment(request: PayseraPaymentRequest): Promise<PayseraPaymentResponse> {
    try {
      if (!this.config.projectId || !this.config.signPassword) {
        throw new Error('PaySera configuration missing. Please set PAYSERA_PROJECT_ID and PAYSERA_SIGN_PASSWORD');
      }

      // Build request parameters
      const params: Record<string, string> = {
        projectid: this.config.projectId,
        orderid: request.orderId,
        accepturl: this.config.acceptUrl + `?provider=paysera&order_id=${request.orderId}`,
        cancelurl: this.config.cancelUrl + `?provider=paysera&order_id=${request.orderId}`,
        callbackurl: this.config.callbackUrl,
        version: PAYSERA_API_VERSION,
        amount: String(request.amount), // Amount in cents
        currency: request.currency,
        country: request.country,
        test: process.env.NODE_ENV === 'production' ? '0' : '1',
        p_email: request.email,
        p_firstname: request.firstName || '',
        p_lastname: request.lastName || '',
        lang: this.mapLanguage(request.language || 'en'),
        paytext: request.description,
        payment: this.resolvePaymentMethodParam(request.paymentMethod),
      };

      // Add HMAC-signed metadata to paytext for secure webhook processing
      const metadata = {
        userId: request.userId,
        productId: request.productId,
        planName: request.planName,
        planInterval: request.planInterval,
        ...(request.discountCode ? { discountCode: request.discountCode } : {}),
      };
      const metaPayload = Buffer.from(JSON.stringify(metadata)).toString('base64');
      const metaSignature = crypto
        .createHmac('sha256', this.config.signPassword)
        .update(metaPayload)
        .digest('hex');
      params.paytext = `${request.description} | META:${metaPayload}.${metaSignature}`;

      // Encode parameters
      const queryString = Object.entries(params)
        .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
        .join('&');

      const encodedData = this.base64UrlEncode(queryString);
      const signature = this.generateSignature(encodedData);

      // Build payment URL
      const paymentUrl = `${PAYSERA_API_URL}?data=${encodedData}&sign=${signature}`;

      paymentLogger.info(`✅ PaySera payment URL created for order ${request.orderId}`);

      return {
        success: true,
        paymentUrl,
        orderId: request.orderId,
      };
    } catch (error: any) {
      paymentLogger.error('❌ PaySera payment creation failed:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  /**
   * Parse and verify callback data from PaySera
   */
  public parseCallback(data: string, ss1: string): { valid: boolean; data?: PayseraCallbackData; metadata?: { userId?: string; productId?: string; discountCode?: string } | null } {
    try {
      // Verify signature
      if (!this.verifySignature(data, ss1)) {
        paymentLogger.error('❌ PaySera callback signature verification failed');
        return { valid: false };
      }

      // Decode data
      const decodedData = this.base64UrlDecode(data);
      const params = new URLSearchParams(decodedData);

      const callbackData: PayseraCallbackData = {
        projectid: params.get('projectid') || '',
        orderid: params.get('orderid') || '',
        payamount: parseInt(params.get('payamount') || '0', 10),
        paycurrency: params.get('paycurrency') || 'EUR',
        status: parseInt(params.get('status') || '0', 10),
        requestid: params.get('requestid') || '',
        test: parseInt(params.get('test') || '0', 10),
        payment: params.get('payment') || '',
        country: params.get('country') || '',
        paytext: params.get('paytext') || '',
        name: params.get('name') || '',
        surename: params.get('surename') || '',
        payer: params.get('payer') || '',
      };

      // Extract and verify HMAC-signed metadata from paytext
      let metadata = null;
      const paytext = callbackData.paytext || '';
      const metaMatch = paytext.match(/META:([A-Za-z0-9+/=]+)\.([a-f0-9]+)/);
      if (metaMatch) {
        const [, metaPayload, metaSignature] = metaMatch;
        const expectedSignature = crypto
          .createHmac('sha256', this.config.signPassword)
          .update(metaPayload)
          .digest('hex');
        if (crypto.timingSafeEqual(Buffer.from(metaSignature, 'hex'), Buffer.from(expectedSignature, 'hex'))) {
          try {
            metadata = JSON.parse(Buffer.from(metaPayload, 'base64').toString('utf-8'));
          } catch {
            paymentLogger.warn('Failed to parse PaySera metadata');
          }
        } else {
          paymentLogger.warn('PaySera metadata signature verification failed - possible tampering');
        }
      }

      paymentLogger.info(`✅ PaySera callback parsed for order ${callbackData.orderid}, status: ${callbackData.status}`);

      return {
        valid: true,
        data: callbackData,
        metadata,
      };
    } catch (error: any) {
      paymentLogger.error('❌ PaySera callback parsing failed:', error);
      return { valid: false };
    }
  }

  /**
   * Map language code to PaySera supported languages
   */
  private mapLanguage(lang: string): string {
    const languageMap: Record<string, string> = {
      en: 'ENG',
      sq: 'ENG', // Albanian - fallback to English
      bs: 'ENG', // Bosnian - fallback to English
      bg: 'ENG', // Bulgarian - fallback to English
      hr: 'ENG', // Croatian - fallback to English
      el: 'ENG', // Greek - fallback to English
      mk: 'ENG', // Macedonian - fallback to English
      me: 'ENG', // Montenegrin - fallback to English
      ro: 'ENG', // Romanian - fallback to English
      sr: 'ENG', // Serbian - fallback to English
      lt: 'LIT', // Lithuanian
      lv: 'LAV', // Latvian
      et: 'EST', // Estonian
      ru: 'RUS', // Russian
      pl: 'POL', // Polish
      de: 'GER', // German
    };
    return languageMap[lang.toLowerCase()] || 'ENG';
  }

  public get projectId(): string {
    return this.config.projectId;
  }

  /**
   * Check if PaySera is configured
   */
  public isConfigured(): boolean {
    return !!(this.config.projectId && this.config.signPassword);
  }

  /**
   * Get supported countries for PaySera
   */
  public getSupportedCountries(): string[] {
    return ['RS', 'AL', 'BA', 'MK', 'ME', 'XK'];
  }

  /**
   * Check if a country is supported by PaySera (for our use case)
   */
  public isCountrySupported(countryCode: string): boolean {
    return this.getSupportedCountries().includes(countryCode.toUpperCase());
  }

  /**
   * Get supported payment methods for Paysera.
   * Google Pay and Apple Pay are available through Paysera's hosted checkout
   * when card payments are enabled — the checkout auto-detects device
   * capabilities and renders the appropriate wallet buttons.
   */
  public getSupportedPaymentMethods(): PayseraPaymentMethod[] {
    return ['card', 'google_pay', 'apple_pay', 'wallet', 'bank'];
  }

  /**
   * Resolve the `payment` parameter for the Paysera API.
   *
   * - 'google_pay' / 'apple_pay': Route through card gateway (Paysera shows
   *   the wallet button automatically on its checkout page for supported devices).
   * - 'card': Standard card-only checkout.
   * - 'bank': Bank transfer only.
   * - 'wallet': E-wallet only.
   * - 'all' / undefined: Show all available methods.
   */
  private resolvePaymentMethodParam(method?: PayseraPaymentMethod): string {
    switch (method) {
      case 'google_pay':
      case 'apple_pay':
        // Google Pay and Apple Pay are processed through the card gateway.
        // Paysera's checkout overlay detects the device and renders the
        // appropriate wallet button when the card method is active.
        return 'card';
      case 'card':
        return 'card';
      case 'bank':
        return 'bank';
      case 'wallet':
        return 'wallet';
      default:
        // Show all available payment methods
        return 'card,wallet,bank';
    }
  }
}

// Export singleton instance
export const payseraService = new PayseraService();
export default payseraService;
