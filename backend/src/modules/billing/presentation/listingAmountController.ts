import type { Request } from 'express';
import Agency from '../../../models/Agency';
import SubscriptionEvent from '../../../models/SubscriptionEvent';
import User from '../../../models/User';
import { createNotificationWithPush } from '../../../services/engagementService';
import { adminLogger } from '../../../utils/logger';
import { AppError, handle } from '../../../shared/http';
import { flag, integer, objectId, optional, readFields, text } from '../../../shared/validation';
import { agencyListingTotals, listingAllowanceOf } from '../application/allowanceOverview';
import { changeListings, type AmountHolder, type ChangedAmount } from '../application/changeListings';

/** Staff look at how many listings an account or an agency has, and change it for the period that runs. */

const MOST = 100_000;

const readChange = (req: Request) => {
  const change = readFields(req.body, {
    add: optional(integer({ min: -MOST, max: MOST })), used: optional(integer({ min: 0, max: MOST })), reason: optional(text({ max: 500 })), tell: optional(flag()),
  });
  if (!change.add && change.used === undefined) throw AppError.badRequest('NOTHING_TO_CHANGE', 'Enter how many listings to add.', 'add');
  return change;
};

const userFrom = async (req: Request) => {
  const user = await User.findById(readFields(req.params, { userId: objectId() }).userId).select('name email');
  if (!user) throw AppError.notFound('User not found');
  return user;
};

const agencyFrom = async (req: Request) => {
  const agency = await Agency.findById(readFields(req.params, { agencyId: objectId() }).agencyId);
  if (!agency) throw AppError.notFound('Agency not found');
  return agency;
};

const tellAdded = (userId: unknown, whose: string, add: number, { limit, until }: ChangedAmount): Promise<unknown> => createNotificationWithPush({
  userId: String(userId), type: 'listing_limit_increased', title: `${add} more listings`, icon: 'check-circle', priority: 'high',
  message: `We added ${add} listings to ${whose}: ${limit} until ${until.toISOString().slice(0, 10)}.`, data: { add, newLimit: limit, actionUrl: '/account/listings' },
}).catch((error: unknown) => adminLogger.error('Telling about added listings failed:', error instanceof Error ? error.message : error));

const change = async (req: Request, to: AmountHolder, owner: { id: unknown; about: unknown; whose: string }): Promise<ChangedAmount> => {
  const { add, used, reason, tell } = readChange(req);
  const amount = await changeListings(to, { add, used });
  await SubscriptionEvent.create({
    subscriptionId: owner.about, userId: owner.id, eventType: 'subscription_updated', store: 'web',
    metadata: { action: 'admin_listings_changed', add, used, limit: amount.limit, until: amount.until, adminUserId: req.user?._id, reason },
  });
  if (add && add > 0 && tell !== false) await tellAdded(owner.id, owner.whose, add, amount);
  return amount;
};

/** GET /api/admin/users/:userId/listings */
export const getUserListings = handle(async (req, res) => {
  res.json({ success: true, ...(await listingAllowanceOf(await userFrom(req))) });
}, 'Error loading the listings of this user');

/** PATCH /api/admin/users/:userId/listings { add?, used?, reason?, tell? } */
export const patchUserListings = handle(async (req, res) => {
  const user = await userFrom(req);
  await change(req, { user }, { id: user._id, about: user._id, whose: 'your plan' });
  res.json({ success: true, ...(await listingAllowanceOf(user)) });
}, 'Error changing the listings of this user');

/** GET /api/admin/agencies/:agencyId/listings */
export const getAgencyListings = handle(async (req, res) => {
  res.json({ success: true, agency: await agencyListingTotals(await agencyFrom(req)) });
}, 'Error loading the listings of this agency');

/** PATCH /api/admin/agencies/:agencyId/listings: only the agency's total changes, nobody gets it for themselves. */
export const patchAgencyListings = handle(async (req, res) => {
  const agency = await agencyFrom(req);
  await change(req, { agency }, { id: agency.ownerId, about: agency._id, whose: `the shared total of ${agency.name}` });
  res.json({ success: true, agency: await agencyListingTotals(agency) });
}, 'Error changing the listings of this agency');
