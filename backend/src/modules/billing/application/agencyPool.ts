import type { Types } from 'mongoose';
import Agency, { type IAgency } from '../../../models/Agency';
import { agencyOwnRule, agencyShare } from '../domain/listingPlan';
import { settlement, useOrder, type PoolAmount } from '../domain/listingPool';
import { amountFor, countUsed } from '../infrastructure/listingAmounts';
import ListingAmount, { type IListingAmount } from '../infrastructure/models/ListingAmount';
import ListingBooking from '../infrastructure/models/ListingBooking';
import { heldPlans, membershipIn } from './holderOf';

/** The listings an agency shares: its own, and what its members bring. */

type PoolAgency = Pick<IAgency, '_id' | 'ownerId' | 'agents' | 'subscription'>;

/** On their own, for an agency they were in before, or set by staff: everything that was not posted for this agency. */
const usedElsewhere = async (amount: IListingAmount, agencyId: unknown): Promise<number> =>
  Math.max(0, amount.used - await ListingBooking.countDocuments({ amountId: amount._id, agencyId }));

const asPoolAmount = async (amount: IListingAmount, agencyId: unknown, broughtBy: string | null): Promise<PoolAmount> => ({
  id: String(amount._id), kind: amount.kind, broughtBy, limit: amount.limit, extra: amount.extra, used: amount.used, until: amount.until,
  usedOutside: broughtBy ? await usedElsewhere(amount, agencyId) : 0,
});

/** Every amount the agency can use now, the one that ends soonest first. Empty when the agency's plan does not run. */
export const poolOf = async (agency: PoolAgency, now = new Date()): Promise<PoolAmount[]> => {
  const membership = await membershipIn(agency, agency.ownerId, now);
  if (!membership.runs) return [];
  const own = await amountFor({ id: agency._id, kind: 'agency' }, agencyOwnRule(membership, now), now);
  const members = [...new Set([agency.ownerId, ...agency.agents].map(String))];
  const brought = await Promise.all(members.map(async (member) => {
    const share = agencyShare(await heldPlans(member, true, now), now);
    return share ? asPoolAmount(await amountFor({ id: member, kind: 'user' }, share, now), agency._id, member) : null;
  }));
  return useOrder([await asPoolAmount(own, agency._id, null), ...brought.filter((amount): amount is PoolAmount => amount !== null)]);
};

const move = async (ids: readonly unknown[], from: Types.ObjectId, to: Types.ObjectId): Promise<void> => {
  const { modifiedCount } = await ListingBooking.updateMany({ _id: { $in: ids }, amountId: from }, { $set: { amountId: to } });
  await countUsed(from, -modifiedCount);
  await countUsed(to, modifiedCount);
};

/** Posts of others move to the own amount of the agency they were made for. */
const returnToAgencies = async (amount: IListingAmount): Promise<void> => {
  const byOthers = await ListingBooking.find({ amountId: amount._id, postedBy: { $ne: amount.holderId } }).select('_id agencyId').lean();
  const agencies = [...new Set(byOthers.map(({ agencyId }) => String(agencyId)))];
  for (const agencyId of agencies) {
    const own = await ListingAmount.findOne({ holderId: agencyId, kind: 'agency_year' }).sort({ until: -1 });
    if (own) await move(byOthers.filter((one) => String(one.agencyId) === agencyId).map(({ _id }) => _id), amount._id as Types.ObjectId, own._id as Types.ObjectId);
  }
};

/**
 * Somebody with a yearly plan has it for themselves again: what they posted
 * for the agency comes off it, what others posted goes back to the agency.
 * Safe to call again; there is then nothing left to move.
 */
export const settleYear = async (amount: IListingAmount): Promise<void> => {
  const byOthers = await ListingBooking.countDocuments({ amountId: amount._id, postedBy: { $ne: amount.holderId } });
  const elsewhere = await ListingBooking.find({
    postedBy: amount.holderId, side: 'agency', amountId: { $nin: [amount._id, null] }, bookedAt: { $gte: amount.from, $lt: amount.until },
  }).sort({ bookedAt: 1 }).select('_id amountId').lean();
  if (byOthers === 0 && elsewhere.length === 0) return;
  await returnToAgencies(amount);
  const { moveIn } = settlement({ limit: amount.limit, extra: amount.extra, used: amount.used, byOthers, ownElsewhere: elsewhere.length });
  for (const booking of elsewhere.slice(0, moveIn)) await move([booking._id], booking.amountId as Types.ObjectId, amount._id as Types.ObjectId);
};

/** Settles the yearly plan of somebody who left an agency, or whose agency's plan ended. */
export const settleYearOf = async (userId: unknown, now = new Date()): Promise<void> => {
  const amounts = await ListingAmount.find({ holderId: userId, kind: 'year', from: { $lte: now }, until: { $gt: now } });
  for (const amount of amounts) await settleYear(amount);
};

export const poolAgency = (agencyId: unknown) => Agency.findById(agencyId).select('ownerId agents subscription');

/** How many listings a member's own Pro adds to their agency. */
export const proShare = (plans: Parameters<typeof agencyShare>[0], now = new Date()): number => agencyShare(plans, now)?.limit ?? 0;
