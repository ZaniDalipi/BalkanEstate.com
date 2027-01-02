import type { Request, Response } from 'express';
import type { IUser } from '../../users/models';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { payseraService } from '../infrastructure/payseraService';
import { AppError, handle } from '../../../shared/http/coded';
import { readFields, text } from '../../../shared/validation';
import { paymentLogger } from '../../../infrastructure/logging/logger';
import { receivePayseraNotice } from '../application/receivePayseraNotice';
import { ownOrder, subscriptionById } from '../application/orderLookup';

const MAX_NOTICE = 8_192;
const field = (req: Request, name: 'data' | 'ss1'): string | null => {
  const value: unknown = req.query[name] ?? (req.body as Record<string, unknown> | undefined)?.[name];
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_NOTICE ? value : null;
};

/**
 * GET|POST /api/payments/paysera/webhook. Open to everybody, so nothing is
 * believed before the signature fits. "OK" tells Paysera to stop repeating the
 * message; it is answered only once the message was dealt with.
 */
export const payseraWebhook = async (req: Request, res: Response): Promise<void> => {
  const data = field(req, 'data');
  const signature = field(req, 'ss1');
  if (!data || !signature) { res.status(400).send('Bad Request: Missing parameters'); return; }
  const parsed = payseraService.isConfigured() ? payseraService.parseCallback(data, signature) : { valid: false as const };
  if (!parsed.valid || !parsed.data) {
    recordSecurityEvent({ type: 'payment.rejected', req, details: { reason: 'signature' } });
    res.status(400).send('Bad Request: Invalid signature');
    return;
  }
  try {
    await receivePayseraNotice(parsed.data, parsed.metadata ?? null);
    res.status(200).send('OK');
  } catch (error) {
    paymentLogger.error(`Payment message for order ${parsed.data.orderid} could not be processed; it will be repeated`, error);
    res.status(500).send('Temporary error');
  }
};

/** GET /api/payments/paysera/verify/:orderId — the state of the caller's own order, nobody else's. */
export const verifyPayseraOrder = handle(async (req, res) => {
  const { orderId } = readFields(req.params, { orderId: text({ max: 100, pattern: /^[A-Za-z0-9_-]+$/ }) });
  const order = await ownOrder(orderId, (req.user as IUser)._id);
  if (!order) throw AppError.notFound('Order not found');
  const answer = { provider: 'paysera', orderId };
  if (order.status !== 'fulfilled') {
    const failed = order.status === 'failed' || order.status === 'expired' || order.status === 'refunded' || order.status === 'dismissed';
    const processing = order.status === 'paid' || order.status === 'review';
    res.status(200).json({
      ...answer, success: false, paymentStatus: failed ? 'failed' : processing ? 'processing' : 'pending',
      message: 'Payment is being processed. Please check back in a few minutes.',
    });
    return;
  }
  const subscription = await subscriptionById(order.subscriptionId);
  res.status(200).json({
    ...answer, success: true, paymentStatus: 'paid',
    subscription: { id: subscription?._id, plan: order.productId, expiresAt: subscription?.expirationDate, status: subscription?.status },
  });
}, 'Error verifying payment');
