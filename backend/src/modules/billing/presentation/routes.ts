import { Router } from 'express';
import { protect } from '../../../middleware/auth';
import { decryptPayload } from '../../../middleware/decryptPayload';
import { applyFreeSubscription, createPayment } from './checkoutController';
import { cancelSubscription, getCustomerPortal, getSubscriptionStatus, reactivateSubscription } from './ownSubscriptionController';
import { payseraWebhook, verifyPayseraOrder } from './payseraController';
import { getAvailablePaymentMethods, getPaymentProviders, getSupportedCountries } from './providerController';

/** /api/payments. A plan starts only with a confirmed payment or a code that covers the whole price. */
export const paymentRouter = Router();
paymentRouter.get('/providers/:countryCode', getPaymentProviders);
paymentRouter.get('/supported-countries', getSupportedCountries);
paymentRouter.get('/methods/:countryCode', getAvailablePaymentMethods);

paymentRouter.post('/create-payment', protect, decryptPayload, createPayment);
paymentRouter.post('/apply-free-subscription', protect, decryptPayload, applyFreeSubscription);
paymentRouter.get('/paysera/verify/:orderId', protect, verifyPayseraOrder);

paymentRouter.get('/subscription-status', protect, getSubscriptionStatus);
paymentRouter.post('/cancel-subscription', protect, cancelSubscription);
paymentRouter.post('/reactivate-subscription', protect, reactivateSubscription);
paymentRouter.get('/customer-portal', protect, getCustomerPortal);

/** Mounted before the limiter for visitors: Paysera sends every customer's messages from the same addresses. */
export const payseraWebhookRouter = Router();
payseraWebhookRouter.route('/').get(payseraWebhook).post(payseraWebhook);
