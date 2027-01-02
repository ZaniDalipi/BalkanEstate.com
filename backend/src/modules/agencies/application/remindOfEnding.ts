import type { IAgency } from '../../../models/Agency';
import Subscription, { type ISubscription } from '../../../models/Subscription';
import User from '../../../models/User';
import { agencyLogger } from '../../../utils/logger';
import { agencyPlanRuns, countOnline, FREE_LISTINGS_ONLINE, holderOf, ownListingRule, ownPro, proShare } from '../../billing';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { endingReminder, REMIND_DAYS_BEFORE, type EndingPlan } from '../domain/endingReminder';
import { seatsTaken } from '../domain/seats';
import { seatsOfPlan } from '../infrastructure/seats';
import { tell } from '../infrastructure/tell';

/** Nobody is charged on the web by itself, so only a plan the store renews needs no reminder. */
const ENDS_SOON = (now: Date, until: Date) => ({
  status: { $in: ['active', 'pending_cancellation', 'canceled'] }, expirationDate: { $gt: now, $lte: until },
  $or: [{ store: { $nin: ['google', 'apple'] } }, { autoRenewing: false }],
});

/** Each end date once, also when two checks run at the same moment. */
const claim = async (plan: ISubscription): Promise<boolean> => (await Subscription.updateOne(
  { _id: plan._id, remindedOfEnd: { $ne: plan.expirationDate } }, { $set: { remindedOfEnd: plan.expirationDate, expiryReminderSent: true } },
)).modifiedCount === 1;

const agencyFacts = async (agency: IAgency, share: number): Promise<EndingPlan['agency']> =>
  ({ name: agency.name, share, seatIsFree: seatsTaken(agency) < await seatsOfPlan() });

const factsOf = async (plan: ISubscription, now: Date): Promise<EndingPlan | null> => {
  const user = await User.findById(plan.userId).select('role');
  if (user?.role !== 'agent') return null;
  const holder = await holderOf(user, now);
  // Only the Pro they have now: not one that a longer or yearly plan replaced
  if (ownPro(holder.plans)?.id !== String(plan._id)) return null;
  const rule = ownListingRule(holder, now);
  if (rule.type !== 'amount') return null;
  const agency = await memberAgencyOf(user._id);
  const member = agency && agencyPlanRuns(agency, now) && String(agency.ownerId) !== String(user._id) ? agency : null;
  return {
    endsAt: plan.expirationDate, listings: rule.limit, per: rule.kind === 'year' ? 'year' : 'month', freeListings: holder.freeListings ?? FREE_LISTINGS_ONLINE,
    online: await countOnline(user._id, member ? 'private' : 'all'), agency: member ? await agencyFacts(member, proShare(holder.plans, now)) : null,
  };
};

/** Tells agents a few days before their Pro ends what they would lose. Returns how many were told. */
export const remindOfEnding = async (now = new Date()): Promise<number> => {
  const plans = await Subscription.find(ENDS_SOON(now, new Date(now.getTime() + REMIND_DAYS_BEFORE * 86_400_000)));
  let told = 0;
  for (const plan of plans) {
    try {
      if (plan.remindedOfEnd?.getTime() === plan.expirationDate.getTime()) continue;
      const facts = await factsOf(plan, now);
      if (!facts || !(await claim(plan))) continue;
      await tell(plan.userId, endingReminder(facts));
      told += 1;
    } catch (error) {
      agencyLogger.error('Reminding of an ending plan failed:', error instanceof Error ? error.message : error);
    }
  }
  return told;
};
