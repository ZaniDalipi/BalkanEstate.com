import Product from '../infrastructure/models/Product';
import Subscription, { type ISubscription } from '../infrastructure/models/Subscription';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';
import { getAppStoreService } from '../infrastructure/appStoreService';
import { fromApple, isComplete, type StorePurchase } from '../domain/storePurchase';
import { askGoogle } from '../infrastructure/storeLookup';
import { syncPurchase } from './storePurchases';

/** What the store says now about a subscription; null when there is no store to ask. */
export const askStoreOf = async (subscription: ISubscription): Promise<StorePurchase | null> => {
  if (subscription.store === 'google' && subscription.purchaseToken && subscription.googlePlayProductId) {
    return askGoogle(subscription.googlePlayProductId, subscription.purchaseToken);
  }
  if (subscription.store !== 'apple' || !subscription.transactionId) return null;
  const latest = await getAppStoreService().latestTransaction(subscription.transactionId);
  const purchase = latest && fromApple(latest.transaction, latest.autoRenewing);
  return purchase && isComplete(purchase) ? purchase : null;
};

export interface Reconciliation { checked: number; changed: number; failed: number }

/** Compares every running mobile subscription with its store, so a lost message is caught up with within a day. */
export const reconcileStores = async (): Promise<Reconciliation> => {
  const result: Reconciliation = { checked: 0, changed: 0, failed: 0 };
  const running = await Subscription.find({ store: { $in: ['google', 'apple'] }, status: { $in: ['active', 'grace', 'pending_cancellation'] } });
  for (const subscription of running) {
    result.checked++;
    const { status: previousStatus } = subscription;
    try {
      const purchase = await askStoreOf(subscription);
      const product = purchase && (await Product.findOne({ productId: subscription.productId }));
      if (!purchase || !product) continue;
      const { status: newStatus, _id, userId, store } = await syncPurchase(subscription, product, purchase);
      if (newStatus === previousStatus) continue;
      result.changed++;
      await SubscriptionEvent.create({
        subscriptionId: _id, userId, store, eventType: 'subscription_reconciled', isReconciliationEvent: true, reconciliationDate: new Date(), previousStatus, newStatus,
      });
    } catch {
      result.failed++;
    }
  }
  return result;
};
