import type { IAgency } from '../../../models/Agency';
import type { IUser } from '../../../models/User';
import { AppError } from '../../../shared/http';
import { agencyOwnRule, ownListingRule, type AmountRule } from '../domain/listingPlan';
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

const addTo = async (holder: { id: unknown; kind: 'user' | 'agency' }, rule: AmountRule, extra: number) => {
  const amount = await amountFor(holder, rule);
  // Never less than nothing extra: staff can take back what they added, not what was bought
  return ListingAmount.findOneAndUpdate({ _id: amount._id }, [{ $set: { extra: { $max: [0, { $add: ['$extra', extra] }] } } }], { new: true });
};

/** Staff add listings to the month or year that runs now; the next one starts with the plan's own number again. */
export const addListings = async (to: { user: Pick<IUser, '_id'> } | { agency: IAgency }, extra: number): Promise<{ limit: number; extra: number; used: number; until: Date }> => {
  let amount;
  if ('agency' in to) {
    const membership = await membershipIn(to.agency, to.agency.ownerId);
    if (!membership.runs) throw AppError.badRequest('AGENCY_PLAN_ENDED', "The agency's plan has ended. Renew it first.");
    amount = await addTo({ id: to.agency._id, kind: 'agency' }, agencyOwnRule(membership), extra);
  } else {
    const rule = ownListingRule(await holderOf(to.user));
    if (rule.type === 'online') throw AppError.badRequest('NO_PAID_PLAN', 'This account has no plan with a number of listings. Give it a plan first.');
    amount = await addTo({ id: to.user._id, kind: 'user' }, rule, extra);
  }
  return { limit: amount!.limit + amount!.extra, extra: amount!.extra, used: amount!.used, until: amount!.until };
};
