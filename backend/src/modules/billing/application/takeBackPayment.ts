import PaymentRecord, { type IPaymentRecord } from '../../../models/PaymentRecord';
import Product from '../../../models/Product';
import Subscription from '../../../models/Subscription';
import User from '../../../models/User';
import { periodBefore } from '../domain/plan';
import { planKindOf } from '../domain/planAccess';
import { agencyPlanTakenBack, planChanged } from '../infrastructure/planChange';
import { clearUserPlan } from '../infrastructure/userPlan';

export interface TakenBack { transactionId: string; reason: string; amount: number }

/**
 * Marks a payment on the web as refunded and takes back the period it paid
 * for. It moves no money itself. Null when there is no such payment any more.
 */
export const takeBackPayment = async ({ transactionId, reason, amount }: TakenBack, now = new Date()): Promise<IPaymentRecord | null> => {
  const paid = await PaymentRecord.findOneAndUpdate(
    { store: 'web', storeTransactionId: transactionId, status: 'completed' },
    { $set: { status: 'refunded', refundDate: now, refundReason: reason, refundAmount: amount } },
  );
  if (!paid?.productId) return paid;

  const [subscription, product] = await Promise.all([
    Subscription.findById(paid.subscriptionId),
    Product.findOne({ productId: paid.productId }).select('billingPeriod').lean(),
  ]);
  if (!subscription) return paid;
  const end = periodBefore(subscription.expirationDate, product?.billingPeriod);
  const over = end <= now;
  subscription.expirationDate = over ? now : end;
  subscription.renewalDate = subscription.expirationDate;
  if (over) { subscription.status = 'refunded'; subscription.refundedAt = now; subscription.autoRenewing = false; }
  await subscription.save();

  const user = await User.findById(paid.userId);
  if (user && String(user.activeSubscriptionId) === String(subscription._id)) {
    if (over) clearUserPlan(user);
    user.subscriptionExpiresAt = subscription.expirationDate;
    await user.save();
  }
  if (planKindOf(paid.productId) === 'agency') await agencyPlanTakenBack(paid.userId);
  await planChanged(paid.userId);
  return paid;
};
