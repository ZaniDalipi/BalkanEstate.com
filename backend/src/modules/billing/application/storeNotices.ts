import Product from '../infrastructure/models/Product';
import Subscription from '../infrastructure/models/Subscription';
import SubscriptionEvent from '../infrastructure/models/SubscriptionEvent';
import type { StorePurchase } from '../domain/storePurchase';
import { subscriptionOf, syncPurchase } from './storePurchases';

export const productById = (productId: string) => Product.findOne({ productId });

/** A subscription of this account, or null. */
export const ownSubscription = (id: string, userId: string) => Subscription.findOne({ _id: id, userId });

/** True the first time a message is seen. */
const isNew = async (notificationId: string | undefined): Promise<boolean> =>
  !notificationId || !(await SubscriptionEvent.exists({ notificationId }));

/** A purchase nobody has linked yet is linked when the app shows it; until then there is nobody to give the plan to. */
export const applyStoreNotice = async (purchase: StorePurchase, eventType: string, notificationId?: string): Promise<string> => {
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

