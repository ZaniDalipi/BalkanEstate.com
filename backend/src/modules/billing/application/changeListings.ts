import type { IAgency } from '../../../models/Agency';
import type { IUser } from '../../../models/User';
import { AppError } from '../../../shared/http';
import { agencyOwnRule, ownListingRule, type AmountRule } from '../domain/listingPlan';
import { amountFor } from '../infrastructure/listingAmounts';
import ListingAmount from '../infrastructure/models/ListingAmount';
import { holderOf, membershipIn } from './holderOf';

export type AmountHolder = { user: Pick<IUser, '_id'> } | { agency: IAgency };
export interface ChangedAmount { limit: number; extra: number; used: number; until: Date }

const runningAmount = async (to: AmountHolder): Promise<{ id: unknown; kind: 'user' | 'agency'; rule: AmountRule }> => {
  if ('agency' in to) {
    const membership = await membershipIn(to.agency, to.agency.ownerId);
    if (!membership.runs) throw AppError.badRequest('AGENCY_PLAN_ENDED', "The agency's plan has ended. Renew it first.");
    return { id: to.agency._id, kind: 'agency', rule: agencyOwnRule(membership) };
  }
  const rule = ownListingRule(await holderOf(to.user));
  if (rule.type === 'online') throw AppError.badRequest('NO_PAID_PLAN', 'This account has no plan with a number of listings. Give it a plan first.');
  return { id: to.user._id, kind: 'user', rule };
};

/**
 * Staff add listings to the month or year that runs now, or correct how many
 * are used. The next period starts with the plan's own number again.
 */
export const changeListings = async (to: AmountHolder, change: { add?: number; used?: number }): Promise<ChangedAmount> => {
  const { id, kind, rule } = await runningAmount(to);
  const amount = await amountFor({ id, kind }, rule);
  const set = {
    // Never less than nothing extra: what was bought is not taken back
    ...(change.add ? { extra: { $max: [0, { $add: ['$extra', change.add] }] } } : {}),
    ...(change.used === undefined ? {} : { used: change.used }),
  };
  const { limit, extra, used, until } = (Object.keys(set).length ? await ListingAmount.findOneAndUpdate({ _id: amount._id }, [{ $set: set }], { new: true }) : null) ?? amount;
  return { limit: limit + extra, extra, used, until };
};

export const addListings = (to: AmountHolder, extra: number): Promise<ChangedAmount> => changeListings(to, { add: extra });
