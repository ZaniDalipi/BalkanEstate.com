import type { Request } from 'express';
import type { IUser } from '../../../models/User';
import { AppError, handle } from '../../../shared/http';
import { optional, readFields, text } from '../../../shared/validation';
import { refundOfferFor, requestRefund } from '../application/refundOffer';

const idOf = (req: Request): string => {
  const id = (req.user as IUser | undefined)?._id;
  if (!id) throw AppError.unauthorized('User not authenticated');
  return String(id);
};

/** GET /api/payments/refund — what the refund policy gives back for the plan they have now. */
export const getRefundOffer = handle(async (req, res) => {
  res.json({ data: await refundOfferFor(idOf(req)) });
}, 'Error reading the refund');

/** POST /api/payments/refund-request — staff decide and send the money. */
export const postRefundRequest = handle(async (req, res) => {
  const { note } = readFields(req.body, { note: optional(text({ max: 500 })) });
  res.json({ data: await requestRefund(idOf(req), note) });
}, 'Error asking for the refund');
