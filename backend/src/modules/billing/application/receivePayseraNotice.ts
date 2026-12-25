import mongoose from 'mongoose';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { payseraService, type PayseraCallbackData } from '../../../services/payseraService';
import { judgeNotice, type PayseraNotice, type Verdict } from '../domain/payseraNotice';
import PaymentOrder, { type IPaymentOrder } from '../infrastructure/models/PaymentOrder';
import { moveOrder } from '../infrastructure/orders';
import { fulfilOrder } from './fulfilOrder';
import { releaseOrderCode } from './releaseOrderCode';

export interface OrderMetadata { userId?: string; productId?: string; discountCode?: string }

const noticeFrom = (data: PayseraCallbackData): PayseraNotice => ({
  projectId: data.projectid,
  orderId: data.orderid,
  status: data.status,
  paidMinor: data.payamount,
  paidCurrency: data.paycurrency.toUpperCase(),
  test: data.test === 1,
  requestId: data.requestid,
});

/** Checkouts opened before orders were stored: the money is kept visible for a person to assign, never lost and never granted blindly. */
const keepUnknownPayment = async (notice: PayseraNotice, metadata: OrderMetadata | null): Promise<void> => {
  const known = notice.status === 1 && Number.isSafeInteger(notice.paidMinor) && notice.paidMinor > 0
    && metadata?.productId && metadata.userId && mongoose.isValidObjectId(metadata.userId);
  recordSecurityEvent({ type: 'payment.rejected', details: { orderId: notice.orderId, reason: 'unknown_order', kept: Boolean(known) } });
  if (!known) return;
  await PaymentOrder.updateOne(
    { orderId: notice.orderId },
    { $setOnInsert: {
      userId: metadata.userId, productId: metadata.productId, provider: 'paysera', status: 'review', codeHeld: false,
      amountMinor: notice.paidMinor, listMinor: notice.paidMinor, currency: notice.paidCurrency, providerRequestId: notice.requestId,
      history: [{ status: 'review', at: new Date(), reason: 'unknown_order' }],
    } },
    { upsert: true },
  );
};

const settlePaid = async (order: IPaymentOrder, notice: PayseraNotice): Promise<void> => {
  const moved = await moveOrder(order.orderId, 'paid', { set: { providerRequestId: notice.requestId } });
  // Not moved: a repeated message. Only an order that was paid but never completed goes on.
  const current = moved ?? (await PaymentOrder.findOne({ orderId: order.orderId, status: 'paid' }));
  if (current) await fulfilOrder(current);
};

const apply = async (order: IPaymentOrder, notice: PayseraNotice, verdict: Verdict): Promise<void> => {
  const { orderId } = order;
  if (verdict.kind === 'paid') return settlePaid(order, notice);
  if (verdict.kind === 'pending') { await moveOrder(orderId, 'pending', { set: { providerRequestId: notice.requestId } }); return; }
  if (verdict.kind === 'mismatch') { await moveOrder(orderId, 'review', { reason: `${verdict.reason}_mismatch`, set: { providerRequestId: notice.requestId } }); return; }
  if (verdict.kind === 'failed') {
    const failed = await moveOrder(orderId, 'failed', { reason: 'not_executed' });
    if (failed) await releaseOrderCode(failed);
    return;
  }
  recordSecurityEvent({ type: 'payment.rejected', userId: String(order.userId), details: { orderId, reason: verdict.reason } });
};

/** Acts on a message whose signature was checked. Throws only when trying again can help. */
export const receivePayseraNotice = async (data: PayseraCallbackData, metadata: OrderMetadata | null): Promise<void> => {
  const notice = noticeFrom(data);
  const order = await PaymentOrder.findOne({ orderId: notice.orderId });
  const verdict = judgeNotice(notice, {
    projectId: payseraService.projectId,
    amountMinor: order?.amountMinor ?? 0,
    currency: order?.currency ?? 'EUR',
    allowTest: process.env.NODE_ENV !== 'production',
  });
  if (order) return apply(order, notice, verdict);
  if (verdict.kind === 'ignored') {
    recordSecurityEvent({ type: 'payment.rejected', details: { orderId: notice.orderId, reason: verdict.reason } });
    return;
  }
  return keepUnknownPayment(notice, metadata);
};
