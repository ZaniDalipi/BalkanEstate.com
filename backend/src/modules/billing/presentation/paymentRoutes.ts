import express from 'express';
import { createUnifiedPayment, getCustomerPortal } from './checkoutController';
import {
  getSubscriptionStatus,
  cancelSubscription,
  applyFreeSubscription,
  reactivateSubscription,
} from './mySubscriptionController';
import { getPaymentProviders, getSupportedCountries, getAvailablePaymentMethods } from './paymentMethodsController';
import { handlePayseraWebhook, verifyPayseraPayment } from './payseraWebhookController';
import { protect } from '../../../middleware/auth';
import { decryptPayload } from '../../../middleware/decryptPayload';
import {
  validateCreatePayment,
  validateCountryCode,
  validateFreeSubscription,
} from './paymentValidation';

const router = express.Router();

// ============================================================
// UNIFIED PAYMENT ENDPOINTS
// ============================================================

/**
 * Create a payment using the appropriate provider based on country
 * POST /api/payments/create-payment
 * Body: { planName, planInterval, amount, productId, countryCode, language, preferredProvider? }
 */
router.post('/create-payment', protect, decryptPayload, validateCreatePayment, createUnifiedPayment);

/**
 * Get payment provider info for a specific country
 * GET /api/payments/providers/:countryCode
 */
router.get('/providers/:countryCode', validateCountryCode, getPaymentProviders);

/**
 * Get all supported countries and their payment providers
 * GET /api/payments/supported-countries
 */
router.get('/supported-countries', getSupportedCountries);

/**
 * Get available payment methods for a country
 * GET /api/payments/methods/:countryCode
 */
router.get('/methods/:countryCode', validateCountryCode, getAvailablePaymentMethods);

// ============================================================
// SUBSCRIPTION MANAGEMENT
// ============================================================

/** Apply free subscription with 100% off coupon */
router.post('/apply-free-subscription', protect, decryptPayload, validateFreeSubscription, applyFreeSubscription);

/** Reactivate an expired subscription (no payment required) */
router.post('/reactivate-subscription', protect, reactivateSubscription);

/** Get subscription status */
router.get('/subscription-status', protect, getSubscriptionStatus);

/** Cancel subscription */
router.post('/cancel-subscription', protect, cancelSubscription);

/** Get customer portal URL (update payment method, view invoices) */
router.get('/customer-portal', protect, getCustomerPortal);

// ============================================================
// PAYSERA ENDPOINTS (bank transfer webhook + verification)
// ============================================================

/** Paysera payment callback (signature-verified, no auth) */
router.post('/paysera/webhook', handlePayseraWebhook);

/** Verify Paysera payment by order ID */
router.get('/paysera/verify/:orderId', protect, verifyPayseraPayment);

// The legacy mock endpoint POST /process (any signed-in user got an active
// subscription without paying) was removed; subscriptions are activated only by
// a verified payment confirmation or a 100% coupon (/apply-free-subscription).

export default router;
