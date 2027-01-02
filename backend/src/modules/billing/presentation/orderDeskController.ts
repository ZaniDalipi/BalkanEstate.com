import type { IUser } from '../../users/models';
import type { Request } from 'express';
import { handle } from '../../../shared/http/coded';
import { integer, oneOf, optional, readFields, text } from '../../../shared/validation';
import { acceptOrder, dismissOrder, listOrders, recordRefund } from '../application/orderDesk';
import { ORDER_STATUSES } from '../domain/orderState';

/** Mounted under /api/admin/payments/orders, which needs `billing.read` or `billing.manage`. */

const adminOf = (req: Request): string => String((req.user as IUser)._id);
const orderIdOf = (req: Request): string => readFields(req.params, { orderId: text({ max: 100, pattern: /^[A-Za-z0-9_-]+$/ }) }).orderId;
const reasonOf = (req: Request): string => readFields(req.body, { reason: text({ min: 3, max: 500 }) }).reason;

export const getOrders = handle(async (req, res) => {
  const { status, page = 1, limit = 50 } = readFields(req.query, {
    status: optional(oneOf(ORDER_STATUSES)), page: optional(integer({ min: 1, max: 10_000 })), limit: optional(integer({ min: 1, max: 100 })),
  });
  res.json(await listOrders({ status, page, limit }));
}, 'Error loading orders');

export const postAcceptOrder = handle(async (req, res) => {
  res.json({ order: await acceptOrder(orderIdOf(req), adminOf(req)) });
}, 'Error accepting the order');

export const postDismissOrder = handle(async (req, res) => {
  res.json({ order: await dismissOrder(orderIdOf(req), adminOf(req), reasonOf(req)) });
}, 'Error dismissing the order');

export const postRefund = handle(async (req, res) => {
  res.json({ order: await recordRefund(orderIdOf(req), adminOf(req), reasonOf(req)) });
}, 'Error recording the refund');
