import DiscountCode from '../infrastructure/models/DiscountCode';
import Product from '../infrastructure/models/Product';
import { User } from '../../users/models';
import { processSubscriptionPayment } from './subscriptionPaymentService';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { fromMinor } from '../domain/money';
import { claimCode } from '../infrastructure/codeClaims';
import PaymentOrder, { type IPaymentOrder } from '../infrastructure/models/PaymentOrder';
import { moveOrder } from '../infrastructure/orders';

/** An order that ran out gave its code back; a payment that still arrives takes it again if it can. */
const takeCodeAgain = async (order: IPaymentOrder): Promise<boolean> => {
  if (!order.discountCodeId || order.codeHeld) return true;
  if (!(await claimCode(order.discountCodeId, order.userId))) return false;
  await PaymentOrder.updateOne({ _id: order._id }, { $set: { codeHeld: true } });
  return true;
};

/**
 * Gives the buyer what a paid order bought. Safe to call again: the payment
 * record is unique per order, so a repeated call finds the first result.
 */
export const fulfilOrder = async (order: IPaymentOrder, by?: string): Promise<IPaymentOrder> => {
  const review = async (reason: string) => (await moveOrder(order.orderId, 'review', { reason, by })) ?? order;
  const [product, user] = await Promise.all([Product.exists({ productId: order.productId }), User.exists({ _id: order.userId })]);
  if (!product || !user) return order.status === 'review' ? order : review(product ? 'account_missing' : 'plan_missing');
  if (!by && !(await takeCodeAgain(order))) return review('code_already_used');

  const result = await processSubscriptionPayment({
    userId: order.userId,
    productId: order.productId,
    store: 'web',
    amount: fromMinor(order.amountMinor),
    currency: order.currency,
    transactionId: order.orderId,
    paidByUser: true,
    discountCode: order.discountCode,
    originalAmount: fromMinor(order.listMinor),
  });
  if (order.discountCodeId && !result.skipped) {
    const code = await DiscountCode.findById(order.discountCodeId).select('source').lean();
    recordSecurityEvent({ type: 'promo.redeemed', userId: String(order.userId), details: { codeId: String(order.discountCodeId), source: code?.source, orderId: order.orderId } });
  }
  return (await moveOrder(order.orderId, 'fulfilled', { by, set: { subscriptionId: result.subscription?._id } })) ?? order;
};
