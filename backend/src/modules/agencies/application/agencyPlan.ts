import type { Types } from 'mongoose';
import { tellAccount } from '../../../infrastructure/realtime/rooms';
import Agency, { type IAgency } from '../../../models/Agency';
import Subscription, { type ISubscription } from '../../../models/Subscription';
import SubscriptionEvent from '../../../models/SubscriptionEvent';
import User from '../../../models/User';
import { AGENCY_PLAN_ID, agencyPlanRuns, heldPlans, ownPro, settleYearOf, syncAccountPlan } from '../../billing';
import { messages } from '../domain/messages';
import { codeOf } from '../domain/seats';
import { makeCodes } from '../infrastructure/codes';
import { endCodePlan, startCodePlan } from '../infrastructure/codePlans';
import { clearNotices, seatsOfPlan } from '../infrastructure/seats';
import { tell } from '../infrastructure/tell';
import { settleSeats } from './settleSeats';

/** The agency's own plan starts, continues or ends, and its people follow. */

const membersOf = (agency: Pick<IAgency, 'agents' | 'ownerId'>): Types.ObjectId[] =>
  agency.agents.filter((id) => String(id) !== String(agency.ownerId));

const syncPerson = async (userId: unknown, agency: IAgency, now: Date): Promise<void> => {
  const user = await User.findById(userId);
  if (!user) return;
  await syncAccountPlan(user, now, agency);
  // Until now they could post for the agency; from today it is only their own plan
  if (!agencyPlanRuns(agency, now) && (user.subscription?.tier ?? 'free') === 'free') user.planEndedAt = now;
  await user.save();
  tellAccount(userId, { type: 'plan-changed' });
};

/**
 * The agency's plan is over. Nobody is removed: agents with a code have no plan
 * until it renews, everybody else keeps their own.
 */
export const agencyPlanEnded = async (agency: IAgency, now = new Date()): Promise<void> => {
  for (const userId of membersOf(agency)) {
    const hadCode = await endCodePlan(userId, 'The agency plan has ended');
    await settleYearOf(userId);
    await syncPerson(userId, agency, now);
    await tell(userId, messages.agencyPlanEnded(agency, hadCode || !!codeOf(agency, userId)));
  }
  await clearNotices(agency._id);
  await syncPerson(agency.ownerId, agency, now);
  await tell(agency.ownerId, messages.ownerPlanEnded(agency));
};

/** Agents with a code have their plan until the agency's new date, unless they pay for Pro by now. */
const continueCodePlans = async (agency: IAgency, now: Date): Promise<void> => {
  const until = new Date(agency.subscription.expiresAt);
  for (const userId of membersOf(agency)) {
    const code = codeOf(agency, userId);
    if (code && !ownPro(await heldPlans(userId, true, now))) await startCodePlan(userId, code.code, until);
  }
};

const setDates = async (agency: IAgency, plan: { startsAt: Date; expiresAt: Date }, ranBefore: boolean): Promise<IAgency> => {
  const { expiresAt } = plan;
  await Agency.updateOne({ _id: agency._id }, {
    $set: {
      'subscription.status': 'active', 'subscription.expiresAt': expiresAt, 'agentCoupons.$[open].expiresAt': expiresAt, 'agentCoupons.$[used].expiresAt': expiresAt,
      ...(ranBefore ? {} : { 'subscription.startDate': plan.startsAt }),
    },
  }, { arrayFilters: [{ 'open.status': 'available' }, { 'used.status': 'used' }] });
  // Saved once more as a document, because the agency's free residences listen to that
  const saved = (await Agency.findById(agency._id)) ?? agency;
  saved.markModified('subscription');
  return saved.save();
};

/** Paid, renewed or given by staff: the agency runs until the new date, with everybody in it. */
export const agencyPlanStarted = async (agencyId: unknown, plan: { startsAt: Date; expiresAt: Date }, now = new Date()): Promise<void> => {
  const before = await Agency.findById(agencyId);
  if (!before) return;
  const ranBefore = agencyPlanRuns(before, now);
  const agency = await setDates(before, plan, ranBefore);
  if (!ranBefore) await clearNotices(agencyId);
  await continueCodePlans(agency, now);
  for (const userId of [agency.ownerId, ...membersOf(agency)]) await syncPerson(userId, agency, now);
  await settleSeats(agencyId, now);
  await makeCodes(agencyId, await seatsOfPlan());
  if (!ranBefore) await Promise.all(membersOf(agency).map((userId) => tell(userId, messages.agencyPlanBack(agency))));
};

const longestAgencyPlan = (ownerId: unknown): Promise<ISubscription | null> => Subscription.findOne({
  userId: { $in: [ownerId, String(ownerId)] }, productId: { $in: [AGENCY_PLAN_ID, 'seller_enterprise_yearly'] },
  status: { $in: ['active', 'trial', 'pending_cancellation', 'canceled'] }, expirationDate: { $gt: new Date() },
}).sort({ expirationDate: -1 });

/** The owner's payment is the agency's plan: an agency never ends before what its owner paid for. */
export const followOwnersPlan = async (agency: IAgency, now = new Date()): Promise<void> => {
  const plan = await longestAgencyPlan(agency.ownerId);
  if (!plan) return;
  if (agencyPlanRuns(agency, now) && new Date(agency.subscription.expiresAt) >= plan.expirationDate) return;
  await agencyPlanStarted(agency._id, { startsAt: plan.startDate > now ? now : plan.startDate, expiresAt: plan.expirationDate }, now);
};

const PASSED = (now: Date) => ({ 'subscription.status': { $in: ['active', 'trial'] }, 'subscription.expiresAt': { $lte: now } });

/** Ends the plan of an agency whose date has passed, once however often it is asked. */
const endIfPassed = async (agencyId: unknown, now: Date): Promise<boolean> => {
  const over = await Agency.findOneAndUpdate({ _id: agencyId, ...PASSED(now) }, { $set: { 'subscription.status': 'expired' } }, { new: true });
  if (!over) return false;
  // Saved once more as a document, because the agency's free residences listen to that
  over.markModified('subscription');
  await over.save();
  await SubscriptionEvent.create({
    subscriptionId: over._id, userId: over.ownerId, eventType: 'subscription_expired', store: 'web', previousStatus: 'active', newStatus: 'expired',
    metadata: { agencyId: String(over._id), agencyName: over.name, expiredAt: now, autoExpired: true },
  });
  await agencyPlanEnded(over, now);
  return true;
};

/** Ends the plans of agencies whose date has passed. Returns how many. */
export const endPassedAgencyPlans = async (now = new Date()): Promise<number> => {
  const passed = await Agency.find(PASSED(now));
  let ended = 0;
  for (const agency of passed) {
    await followOwnersPlan(agency, now);
    if (await endIfPassed(agency._id, now)) ended += 1;
  }
  return ended;
};

/** Ends an agency's plan today, by staff or because it was refunded. */
export const endAgencyPlan = async (agencyId: unknown, now = new Date()): Promise<void> => {
  await Agency.updateOne({ _id: agencyId, 'subscription.expiresAt': { $gt: now } }, { $set: { 'subscription.expiresAt': now } });
  await endIfPassed(agencyId, now);
};

/** A payment for the agency went back: it runs only until what is left of its owner's plan. */
export const cutAgencyPlan = async (ownerId: unknown, now = new Date()): Promise<void> => {
  const agency = await Agency.findOne({ ownerId });
  if (!agency) return;
  const left = await longestAgencyPlan(ownerId);
  if (left) await agencyPlanStarted(agency._id, { startsAt: left.startDate, expiresAt: left.expirationDate }, now);
  else await endAgencyPlan(agency._id, now);
};
