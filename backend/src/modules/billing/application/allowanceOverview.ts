import type { IAgency } from '../../../models/Agency';
import type { IUser } from '../../../models/User';
import { agencyOwnRule, ownListingRule } from '../domain/listingPlan';
import { leftOf, poolTotal, type PoolAmount } from '../domain/listingPool';
import { amountFor } from '../infrastructure/listingAmounts';
import ListingAmount from '../infrastructure/models/ListingAmount';
import ListingBooking from '../infrastructure/models/ListingBooking';
import { countOnline } from '../infrastructure/onlinePlaces';
import { poolAgency, poolOf, settleYear } from './agencyPool';
import { holderOf, membershipIn, type HolderAccount } from './holderOf';
import type { PostingRole } from './listingAllowance';

/** What somebody has and has used, for the screens. */

export interface OwnAllowance {
  per: 'month' | 'year' | 'online';
  limit: number;
  used: number;
  left: number;
  renewsAt: Date | null;
}
export interface AgencyAllowance { limit: number; used: number; left: number; runs: boolean; renewsAt: Date | null }
export interface ListingAllowance {
  /** As a private seller; for somebody in no agency, everything they post. */
  own: OwnAllowance;
  agency: AgencyAllowance | null;
}

const ownAllowance = async (holder: HolderAccount): Promise<OwnAllowance> => {
  const rule = ownListingRule(holder);
  if (rule.type === 'online') {
    const used = await countOnline(holder.userId, rule.counts);
    return { per: 'online', limit: rule.limit, used, left: Math.max(0, rule.limit - used), renewsAt: null };
  }
  let amount = await amountFor({ id: holder.userId, kind: 'user' }, rule);
  if (rule.kind === 'year') {
    await settleYear(amount);
    amount = (await ListingAmount.findById(amount._id)) ?? amount;
  }
  return {
    per: rule.kind === 'year' ? 'year' : 'month', limit: amount.limit + amount.extra, used: amount.used, left: leftOf(amount), renewsAt: amount.until,
  };
};

const agencyAllowanceFrom = (pool: readonly PoolAmount[]): AgencyAllowance =>
  ({ ...poolTotal(pool), runs: pool.length > 0, renewsAt: pool.find(({ broughtBy }) => broughtBy === null)?.until ?? null });

export const listingAllowanceOf = async (user: Pick<IUser, '_id'>): Promise<ListingAllowance> => {
  const holder = await holderOf(user);
  const agency = holder.membership ? await poolAgency(holder.membership.agencyId) : null;
  return { own: await ownAllowance(holder), agency: agency ? agencyAllowanceFrom(await poolOf(agency)) : null };
};

/** How many more listings somebody can post now in this role. */
export const listingsLeftFor = async (user: Pick<IUser, '_id'>, role: PostingRole): Promise<number> => {
  const { own, agency } = await listingAllowanceOf(user);
  return role === 'agent' && agency ? agency.left : own.left;
};

export interface AgencyListingTotals extends AgencyAllowance {
  /** The agency's own amount and each member's, with who brought it. */
  parts: { broughtBy: string | null; kind: PoolAmount['kind']; limit: number; until: Date }[];
  /** How many each person posted for the agency in its year. */
  posted: { userId: string; count: number }[];
}

export const agencyListingTotals = async (agency: Pick<IAgency, '_id' | 'ownerId' | 'agents' | 'subscription'>): Promise<AgencyListingTotals> => {
  const pool = await poolOf(agency);
  const membership = await membershipIn(agency, agency.ownerId);
  const { from } = agencyOwnRule(membership);
  const posted = await ListingBooking.aggregate<{ _id: unknown; count: number }>([
    { $match: { agencyId: agency._id, side: 'agency', bookedAt: { $gte: from } } }, { $group: { _id: '$postedBy', count: { $sum: 1 } } }, { $sort: { count: -1 } },
  ]);
  return {
    ...agencyAllowanceFrom(pool),
    parts: pool.map((part) => ({ broughtBy: part.broughtBy, kind: part.kind, limit: Math.max(0, part.limit + part.extra - part.usedOutside), until: part.until })),
    posted: posted.map(({ _id, count }) => ({ userId: String(_id), count })),
  };
};
