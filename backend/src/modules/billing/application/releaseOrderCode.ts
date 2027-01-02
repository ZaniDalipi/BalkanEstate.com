import { releaseCode } from '../infrastructure/codeClaims';
import PaymentOrder, { type IPaymentOrder } from '../infrastructure/models/PaymentOrder';

/** Gives an order's code back, once, however often it is called. */
export const releaseOrderCode = async (order: IPaymentOrder): Promise<void> => {
  if (!order.discountCodeId) return;
  const held = await PaymentOrder.updateOne({ _id: order._id, codeHeld: true }, { $set: { codeHeld: false } });
  if (held.modifiedCount === 1) await releaseCode(order.discountCodeId, order.userId);
};
