import PaymentOrder from '../infrastructure/models/PaymentOrder';
import { moveOrder } from '../infrastructure/orders';
import { releaseOrderCode } from './releaseOrderCode';

const UNPAID_AFTER_MS = 24 * 60 * 60 * 1000;

/** Closes checkouts nobody paid within a day and gives their codes back. A payment that still arrives is honoured. */
export const expireUnpaidOrders = async (now = new Date()): Promise<number> => {
  const stale = await PaymentOrder.find({ status: 'created', createdAt: { $lt: new Date(now.getTime() - UNPAID_AFTER_MS) } }).limit(500);
  for (const order of stale) {
    const moved = await moveOrder(order.orderId, 'expired', { reason: 'not_paid' });
    if (moved) await releaseOrderCode(moved);
  }
  return stale.length;
};
