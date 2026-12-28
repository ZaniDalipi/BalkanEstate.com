import Agency from '../../../models/Agency';
import User from '../../../models/User';
import { agencyLogger } from '../../../utils/logger';
import { settleHiddenListings } from '../../properties/application/hideExtraListings';
import { HIDE_AFTER_DAYS } from '../../properties/domain/extraListings';
import { forgetShownAgencies } from '../infrastructure/shownAgencies';
import { endPassedAgencyPlans } from './agencyPlan';
import { followPlanChange } from './followPlanChange';
import { settleSeats } from './settleSeats';

export interface CheckResult { agenciesEnded: number; plansEnded: number; hidden: number }

/** One account or agency that fails never stops the others. */
const forEach = async <T>(items: readonly T[], what: string, work: (item: T) => Promise<unknown>): Promise<void> => {
  for (const item of items) {
    await work(item).catch((error: unknown) => agencyLogger.error(`${what} failed:`, error instanceof Error ? error.message : error));
  }
};

const followEndedPlans = async (now: Date): Promise<number> => {
  const ended = await User.find({ 'subscription.tier': { $ne: 'free' }, 'subscription.expiresAt': { $lte: now } }).select('_id').lean();
  await forEach(ended, 'Following an ended plan', ({ _id }) => followPlanChange(_id));
  return ended.length;
};

const settleAllSeats = async (now: Date): Promise<void> => {
  const agencies = await Agency.find({ 'subscription.status': { $in: ['active', 'trial'] }, 'subscription.expiresAt': { $gt: now }, 'agents.0': { $exists: true } }).select('_id').lean();
  await forEach(agencies, 'Settling the seats of an agency', ({ _id }) => settleSeats(_id, now));
};

const hideExtras = async (now: Date): Promise<number> => {
  const users = await User.find({ planEndedAt: { $lte: new Date(now.getTime() - HIDE_AFTER_DAYS * 86_400_000) } }).select('_id planEndedAt keepListings');
  let hidden = 0;
  await forEach(users, 'Hiding listings', async (user) => { hidden += (await settleHiddenListings(user, now)).hidden; });
  return hidden;
};

/** What time alone changes: plans that ended, notices that ran out and listings to hide. */
export const regularCheck = async (now = new Date()): Promise<CheckResult> => {
  const agenciesEnded = await endPassedAgencyPlans(now);
  const plansEnded = await followEndedPlans(now);
  await settleAllSeats(now);
  const hidden = await hideExtras(now);
  await forgetShownAgencies();
  return { agenciesEnded, plansEnded, hidden };
};
