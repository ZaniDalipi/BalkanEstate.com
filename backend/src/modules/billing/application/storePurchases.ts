import PaymentRecord from '../../../models/PaymentRecord';
import type { IProduct } from '../../../models/Product';
import Subscription, { type ISubscription } from '../../../models/Subscription';
import User from '../../../models/User';
import { processSubscriptionPayment } from '../../../services/subscriptionPaymentService';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { AppError } from '../../../shared/http';
import { planKindOf } from '../domain/planAccess';
import type { StorePurchase } from '../domain/storePurchase';
import { agencyPlanTakenBack, planChanged } from '../infrastructure/planChange';
import { clearUserPlan } from '../infrastructure/userPlan';

const keyField = (store: StorePurchase['store']) => (store === 'google' ? 'purchaseToken' : 'transactionId');

export const subscriptionOf = (purchase: Pick<StorePurchase, 'store' | 'key'>) =>
  Subscription.findOne({ store: purchase.store, [keyField(purchase.store)]: purchase.key });

const pay = (userId: string, product: Pick<IProduct, 'productId' | 'price' | 'currency'>, purchase: StorePurchase) => processSubscriptionPayment({
  userId, productId: product.productId, store: purchase.store, amount: purchase.price ?? product.price, currency: purchase.currency ?? product.currency,
  purchaseToken: purchase.store === 'google' ? purchase.key : undefined, transactionId: purchase.paymentId,
  storeKey: purchase.key, startDate: purchase.startsAt, periodEndsAt: purchase.expiresAt, paidByUser: true,
});

/** Links a purchase made in the app to the account that shows it. A purchase belongs to one account only. */
export const linkPurchase = async (userId: string, product: IProduct, purchase: StorePurchase): Promise<ISubscription> => {
  if (purchase.state !== 'active') throw AppError.badRequest('PURCHASE_NOT_ACTIVE', 'This purchase is not active at the store');
  const known = await subscriptionOf(purchase);
  if (known && String(known.userId) !== userId) {
    recordSecurityEvent({ type: 'payment.rejected', userId, details: { reason: 'purchase_of_other_account', store: purchase.store } });
    throw AppError.conflict('PURCHASE_LINKED', 'This purchase already belongs to another account');
  }
  if (known) return syncPurchase(known, product, purchase);
  const { subscription } = await pay(userId, product, purchase);
  if (!subscription) throw AppError.conflict('PURCHASE_LINKED', 'This purchase was already used');
  if (String(subscription.userId) !== userId) throw AppError.conflict('PURCHASE_LINKED', 'This purchase already belongs to another account');
  return subscription;
};

const endPlan = async (subscription: ISubscription): Promise<void> => {
  const user = await User.findById(subscription.userId);
  if (user && String(user.activeSubscriptionId) === String(subscription._id)) {
    clearUserPlan(user);
    await user.save();
  }
  if (planKindOf(subscription.productId) === 'agency') await agencyPlanTakenBack(subscription.userId);
  await planChanged(subscription.userId);
};

/** One refund per payment, however often the store repeats its message. */
const recordRefund = async (subscription: ISubscription, purchase: StorePurchase): Promise<void> => {
  const refund = {
    userId: subscription.userId, subscriptionId: subscription._id, productId: subscription.productId, transactionType: 'refund', status: 'completed',
    transactionDate: new Date(), amount: -(purchase.price ?? subscription.price), currency: purchase.currency ?? subscription.currency,
  };
  await PaymentRecord.updateOne({ store: purchase.store, storeTransactionId: `${purchase.paymentId}_refund` }, { $setOnInsert: refund }, { upsert: true });
};

/** Brings our subscription in line with what the store says now. */
export const syncPurchase = async (
  subscription: ISubscription, product: Pick<IProduct, 'productId' | 'price' | 'currency'>, purchase: StorePurchase,
): Promise<ISubscription> => {
  const before = subscription.status;
  const old = purchase.expiresAt < subscription.expirationDate;
  if (purchase.state === 'refunded') await recordRefund(subscription, purchase);
  // A late message about an earlier period changes nothing about the current one.
  if (old && purchase.state !== 'ended' && purchase.state !== 'paused') return subscription;

  if (purchase.state === 'active') {
    const paid = await PaymentRecord.exists({ store: purchase.store, storeTransactionId: purchase.paymentId });
    subscription.status = purchase.autoRenewing || !paid ? 'active' : 'pending_cancellation';
    subscription.expirationDate = purchase.expiresAt;
    subscription.renewalDate = purchase.expiresAt;
    subscription.gracePeriodEndDate = undefined;
    await subscription.save();
    if (!paid) await pay(String(subscription.userId), product, purchase);
    const willCancelAt = purchase.autoRenewing ? undefined : purchase.expiresAt;
    const saved = await Subscription.findById(subscription._id);
    if (!saved) return subscription;
    saved.set({ autoRenewing: purchase.autoRenewing, willCancelAt, status: purchase.autoRenewing ? 'active' : 'pending_cancellation' });
    await saved.save();
    return saved;
  }

  const now = new Date();
  if (purchase.state === 'grace' || purchase.state === 'pending') {
    subscription.status = 'grace';
    subscription.gracePeriodEndDate = purchase.expiresAt;
  } else {
    subscription.status = purchase.state === 'refunded' ? 'refunded' : purchase.state === 'paused' ? 'paused' : 'expired';
    subscription.autoRenewing = false;
    if (purchase.state === 'refunded') subscription.refundedAt = now;
    if (purchase.state === 'paused') subscription.pausedAt = now;
  }
  await subscription.save();
  if (subscription.status !== 'grace') await endPlan(subscription);
  if (before !== subscription.status) {
    recordSecurityEvent({ type: 'payment.state_changed', userId: String(subscription.userId), details: { store: purchase.store, subscriptionId: String(subscription._id), from: before, to: subscription.status } });
  }
  return subscription;
};
