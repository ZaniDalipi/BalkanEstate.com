import PaymentRecord from '../../../models/PaymentRecord';
import Product from '../../../models/Product';
import Subscription from '../../../models/Subscription';
import User from '../../../models/User';
import { AppError } from '../../../shared/http';
import { fromMinor } from '../domain/money';
import type { OrderStatus } from '../domain/orderState';
import { periodBefore } from '../domain/plan';
import { planKindOf } from '../domain/planAccess';
import PaymentOrder, { type IPaymentOrder } from '../infrastructure/models/PaymentOrder';
import { moveOrder } from '../infrastructure/orders';
import { agencyPlanTakenBack, planChanged } from '../infrastructure/planChange';
import { clearUserPlan } from '../infrastructure/userPlan';
import { fulfilOrder } from './fulfilOrder';
import { releaseOrderCode } from './releaseOrderCode';

/** What an administrator does with orders that need a person: payments that did not fit, and refunds. */

type OrderRow = Pick<IPaymentOrder, 'orderId' | 'userId' | 'productId' | 'status' | 'amountMinor' | 'currency' | 'discountCode' | 'providerRequestId' | 'history' | 'createdAt'> & { amount: number };

export const listOrders = async ({ status, page, limit }: { status?: OrderStatus; page: number; limit: number }): Promise<{ orders: OrderRow[]; total: number; page: number; limit: number }> => {
  const filter = status ? { status } : {};
  const [orders, total] = await Promise.all([
    PaymentOrder.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    PaymentOrder.countDocuments(filter),
  ]);
  return { orders: orders.map(({ orderId, userId, productId, status: state, amountMinor, currency, discountCode, providerRequestId, history, createdAt }) =>
    ({ orderId, userId, productId, status: state, amountMinor, amount: fromMinor(amountMinor), currency, discountCode, providerRequestId, history, createdAt })), total, page, limit };
};

const orderOf = async (orderId: string): Promise<IPaymentOrder> => {
  const order = await PaymentOrder.findOne({ orderId });
  if (!order) throw AppError.notFound('Order not found');
  return order;
};
const wrongState = (): AppError => AppError.conflict('ORDER_STATE', 'This is not possible in the current state of the order');

/** Accepts a payment under review as it is and starts the plan. */
export const acceptOrder = async (orderId: string, adminId: string): Promise<IPaymentOrder> => {
  const order = await orderOf(orderId);
  if (order.status !== 'review') throw wrongState();
  const accepted = await fulfilOrder(order, adminId);
  if (accepted.status !== 'fulfilled') throw AppError.conflict('ORDER_NOT_POSSIBLE', 'The account or the plan of this order no longer exists');
  return accepted;
};

/** Closes a payment under review without a plan, e.g. after the money went back. */
export const dismissOrder = async (orderId: string, adminId: string, reason: string): Promise<IPaymentOrder> => {
  const moved = await moveOrder(orderId, 'dismissed', { by: adminId, reason });
  if (!moved) { await orderOf(orderId); throw wrongState(); }
  await releaseOrderCode(moved);
  return moved;
};

/**
 * Records a refund that was made at the payment provider, and takes back the
 * period it paid for. It moves no money itself.
 */
export const recordRefund = async (orderId: string, adminId: string, reason: string): Promise<IPaymentOrder> => {
  const moved = await moveOrder(orderId, 'refunded', { by: adminId, reason });
  if (!moved) { await orderOf(orderId); throw wrongState(); }
  const amount = fromMinor(moved.amountMinor);
  const now = new Date();
  const paid = await PaymentRecord.findOneAndUpdate(
    { store: 'web', storeTransactionId: orderId, status: 'completed' },
    { $set: { status: 'refunded', refundDate: now, refundReason: reason, refundAmount: amount } },
  );
  if (!paid || !moved.subscriptionId) return moved;

  const [subscription, product] = await Promise.all([
    Subscription.findById(moved.subscriptionId),
    Product.findOne({ productId: moved.productId }).select('billingPeriod').lean(),
  ]);
  if (!subscription) return moved;
  const end = periodBefore(subscription.expirationDate, product?.billingPeriod);
  const over = end <= now;
  subscription.expirationDate = over ? now : end;
  subscription.renewalDate = subscription.expirationDate;
  if (over) { subscription.status = 'refunded'; subscription.refundedAt = now; subscription.autoRenewing = false; }
  await subscription.save();

  const user = await User.findById(moved.userId);
  if (user && String(user.activeSubscriptionId) === String(subscription._id)) {
    if (over) clearUserPlan(user);
    user.subscriptionExpiresAt = subscription.expirationDate;
    await user.save();
  }
  if (planKindOf(moved.productId) === 'agency') await agencyPlanTakenBack(moved.userId);
  await planChanged(moved.userId);
  return moved;
};
