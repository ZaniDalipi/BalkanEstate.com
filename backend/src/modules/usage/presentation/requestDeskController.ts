import type { Request } from 'express';
import type { IUser } from '../../../models/User';
import { handle } from '../../../shared/http';
import { integer, objectId, oneOf, optional, readFields, text } from '../../../shared/validation';
import { COUPON_TIERS } from '../../promotions';
import { declineRequest, grantRequest, listRequests, viewRequest } from '../application/requestDesk';
import { REQUEST_STATUSES } from '../infrastructure/models/LimitRequest';

const adminOf = (req: Request): string => String((req.user as IUser)._id);
const idOf = (req: Request): string => readFields(req.params, { id: objectId() }).id;

/** GET /api/admin/limit-requests?status=open&page=1 */
export const getRequests = handle(async (req, res) => {
  res.json(await listRequests(readFields(req.query, { status: optional(oneOf(REQUEST_STATUSES)), page: optional(integer({ min: 1, max: 100_000 })) })));
}, 'Error loading the requests');

/** POST /api/admin/limit-requests/:id/grant { amount, tier? } */
export const postGrant = handle(async (req, res) => {
  const given = readFields(req.body, { amount: integer({ min: 1, max: 10_000 }), tier: optional(oneOf(COUPON_TIERS)) });
  res.json({ request: await viewRequest(await grantRequest(idOf(req), given, adminOf(req))) });
}, 'Error adding to the limit');

/** POST /api/admin/limit-requests/:id/decline { reason? } */
export const postDecline = handle(async (req, res) => {
  const { reason } = readFields(req.body, { reason: optional(text({ max: 500 })) });
  res.json({ request: await viewRequest(await declineRequest(idOf(req), reason, adminOf(req))) });
}, 'Error declining the request');
