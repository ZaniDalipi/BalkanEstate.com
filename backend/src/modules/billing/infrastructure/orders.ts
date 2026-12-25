import crypto from 'crypto';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { statesBefore, type OrderStatus } from '../domain/orderState';
import PaymentOrder, { type IPaymentOrder } from './models/PaymentOrder';

/** 128 random bits: an order cannot be guessed or enumerated. */
export const newOrderId = (): string => `BE_${crypto.randomBytes(16).toString('hex')}`;

interface MoveNote { reason?: string; by?: string; set?: Partial<IPaymentOrder> }

/**
 * Moves an order on, in one atomic step that only one caller can win. Answers
 * the moved order, or null when it was not in a state that allows the move.
 */
export const moveOrder = async (orderId: string, to: OrderStatus, { reason, by, set }: MoveNote = {}): Promise<IPaymentOrder | null> => {
  const order = await PaymentOrder.findOneAndUpdate(
    { orderId, status: { $in: statesBefore(to) } },
    { $set: { ...set, status: to }, $push: { history: { status: to, at: new Date(), reason, by } } },
    { new: true },
  );
  if (order) {
    recordSecurityEvent({
      type: to === 'review' ? 'payment.rejected' : 'payment.state_changed',
      userId: String(order.userId),
      details: { orderId, status: to, reason, by, productId: order.productId, amountMinor: order.amountMinor, currency: order.currency },
    });
  }
  return order;
};
