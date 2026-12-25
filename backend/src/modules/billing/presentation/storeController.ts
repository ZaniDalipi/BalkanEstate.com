import type { Request } from 'express';
import Product from '../../../models/Product';
import Subscription from '../../../models/Subscription';
import SubscriptionEvent from '../../../models/SubscriptionEvent';
import type { IUser } from '../../../models/User';
import { getAppStoreService } from '../../../services/appStoreService';
import { getGooglePlayService } from '../../../services/googlePlayService';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { AppError, handle } from '../../../shared/http';
import { objectId, optional, readFields, text } from '../../../shared/validation';
import { fromApple, isComplete, type AppleTransaction, type StorePurchase } from '../domain/storePurchase';
import { askStoreOf } from '../application/reconcileStores';
import { linkPurchase, subscriptionOf, syncPurchase } from '../application/storePurchases';
import { verifyAppleJws } from '../infrastructure/appleJws';
import { isFromOurPubsub } from '../infrastructure/pubsubSender';
import { askApple, askGoogle } from '../infrastructure/storeLookup';

const userIdOf = (req: Request): string => String((req.user as IUser)._id);

/** POST /api/subscriptions: a purchase made in the mobile app, checked with its store. */
export const createSubscription = handle(async (req, res) => {
  const input = readFields(req.body, {
    productId: text({ min: 1, max: 100 }), store: text({ max: 20 }), purchaseToken: optional(text({ max: 4_000 })),
    transactionId: optional(text({ max: 64, pattern: /^\d+$/ })),
  });
  const product = await Product.findOne({ productId: input.productId });
  if (!product) throw AppError.notFound('Product not found');
  // Web purchases are activated by the payment provider's confirmation (or a full discount), never by the client asking for it.
  if (input.store === 'web') throw AppError.badRequest('WEB_PURCHASE_NOT_ALLOWED', 'Web subscriptions are activated after payment confirmation');

  let purchase: StorePurchase;
  if (input.store === 'google' && input.purchaseToken && product.googlePlayProductId) purchase = await askGoogle(product.googlePlayProductId, input.purchaseToken);
  else if (input.store === 'apple' && input.transactionId && product.appStoreProductId) purchase = await askApple(input.transactionId);
  else throw AppError.badRequest('INVALID_PURCHASE', 'Invalid store or missing purchase information');
  if (purchase.storeProductId !== (input.store === 'google' ? product.googlePlayProductId : product.appStoreProductId)) {
    throw AppError.badRequest('PURCHASE_OTHER_PRODUCT', 'This purchase is for another product');
  }

  const subscription = await linkPurchase(userIdOf(req), product, purchase);
  const { status, startDate, expirationDate } = subscription;
  res.status(201).json({
    message: 'Subscription created successfully',
    subscription: { id: subscription._id, productId: subscription.productId, status, startDate, expirationDate },
    user: { id: userIdOf(req), email: (req.user as IUser).email, isSubscribed: true, subscriptionPlan: subscription.productId },
  });
}, 'Error creating subscription');

/** POST /api/subscriptions/:id/verify: asks the store again. */
export const verifySubscription = handle(async (req, res) => {
  const { id } = readFields(req.params, { id: objectId() });
  const stored = await Subscription.findOne({ _id: id, userId: userIdOf(req) });
  if (!stored) throw AppError.notFound('Subscription not found');
  const product = await Product.findOne({ productId: stored.productId });
  const purchase = product && (await askStoreOf(stored));
  const subscription = product && purchase ? await syncPurchase(stored, product, purchase) : stored;
  const { status, expirationDate, autoRenewing } = subscription;
  res.json({
    message: 'Subscription verified and synced', subscription: { id: subscription._id, status, expirationDate, autoRenewing, isActive: subscription.isActive() },
  });
}, 'Error verifying subscription');

/** True the first time a message is seen. */
const isNew = async (notificationId: string | undefined): Promise<boolean> =>
  !notificationId || !(await SubscriptionEvent.exists({ notificationId }));

/** A purchase nobody has linked yet is linked when the app shows it; until then there is nobody to give the plan to. */
const apply = async (purchase: StorePurchase, eventType: string, notificationId?: string): Promise<string> => {
  if (!(await isNew(notificationId))) return 'Notification was already processed';
  const subscription = await subscriptionOf(purchase);
  if (!subscription) return 'Purchase is not linked to an account yet';
  const product = await Product.findOne({ productId: subscription.productId });
  if (!product) throw new Error('Product of a subscription is missing');
  const synced = await syncPurchase(subscription, product, purchase);
  // Written last: when something fails on the way, the store's next try does it again.
  await SubscriptionEvent.create({
    subscriptionId: synced._id, userId: synced.userId, store: purchase.store, eventType, notificationId, newStatus: synced.status,
  });
  return 'Notification processed successfully';
};

/** POST /api/webhooks/google-play */
export const googlePlayWebhook = handle(async (req, res) => {
  if (!(await isFromOurPubsub(req.headers.authorization))) {
    recordSecurityEvent({ type: 'payment.rejected', req, details: { reason: 'google_play_sender_not_verified' } });
    throw AppError.unauthorized('Sender could not be verified');
  }
  const { message } = req.body as { message?: { data?: unknown; messageId?: unknown } };
  if (typeof message?.data !== 'string') throw AppError.badRequest('INVALID_MESSAGE', 'Invalid Pub/Sub message');
  const { packageName, testNotification, subscriptionNotification: change } = JSON.parse(Buffer.from(message.data, 'base64').toString('utf-8')) as {
    packageName?: string; testNotification?: unknown; subscriptionNotification?: { notificationType: number; purchaseToken: string; subscriptionId: string };
  };
  if (testNotification) { res.json({ message: 'Test notification received' }); return; }
  if (typeof change?.purchaseToken !== 'string' || typeof change.subscriptionId !== 'string' || packageName !== getGooglePlayService().packageName) {
    throw AppError.badRequest('INVALID_MESSAGE', 'No subscription notification data');
  }
  const purchase = await askGoogle(change.subscriptionId, change.purchaseToken);
  // Google revokes (12) a refunded purchase; the purchase itself then only looks ended.
  if (change.notificationType === 12) purchase.state = 'refunded';
  res.json({ message: await apply(purchase, `google_play_${Number(change.notificationType)}`, message.messageId ? `google_${String(message.messageId)}` : undefined) });
}, 'Error processing notification');

interface AppleNotification {
  notificationType?: string; subtype?: string; notificationUUID?: string;
  data?: { bundleId?: string; environment?: string; signedTransactionInfo?: string; signedRenewalInfo?: string };
}

/** POST /api/webhooks/app-store */
export const appStoreWebhook = handle(async (req, res) => {
  const refuse = (reason: string): never => {
    recordSecurityEvent({ type: 'payment.rejected', req, details: { reason } });
    throw AppError.unauthorized('Invalid signature');
  };
  const { signedPayload } = req.body as { signedPayload?: unknown };
  if (!signedPayload) throw AppError.badRequest('INVALID_MESSAGE', 'Missing signed payload');
  const notification = verifyAppleJws<AppleNotification>(signedPayload) ?? refuse('app_store_signature');
  const { data, notificationType, subtype, notificationUUID } = notification;
  if (notificationType === 'TEST') { res.json({ message: 'Test notification received' }); return; }
  const { bundleId, environment } = getAppStoreService().config;
  if (data?.bundleId !== bundleId || data?.environment?.toLowerCase() !== environment) {
    refuse('app_store_other_app');
  }
  if (!data?.signedTransactionInfo) throw AppError.badRequest('INVALID_MESSAGE', 'Missing transaction info');
  const transaction = verifyAppleJws<AppleTransaction>(data.signedTransactionInfo) ?? refuse('app_store_transaction_signature');
  const renewal = data.signedRenewalInfo ? verifyAppleJws<{ autoRenewStatus?: number; gracePeriodExpiresDate?: number }>(data.signedRenewalInfo) : null;
  const purchase = fromApple(transaction, renewal ? renewal.autoRenewStatus === 1 : subtype !== 'AUTO_RENEW_DISABLED');
  if (!isComplete(purchase)) throw AppError.badRequest('INVALID_MESSAGE', 'Transaction info is not complete');
  if (notificationType === 'DID_FAIL_TO_RENEW' && subtype === 'GRACE_PERIOD' && renewal?.gracePeriodExpiresDate) {
    purchase.state = 'grace';
    purchase.expiresAt = new Date(renewal.gracePeriodExpiresDate);
  }
  res.json({ message: await apply(purchase, `app_store_${String(notificationType).toLowerCase()}`, notificationUUID ? `apple_${notificationUUID}` : undefined) });
}, 'Error processing notification');
