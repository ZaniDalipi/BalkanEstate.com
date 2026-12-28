import type { HydratedDocument, Types } from 'mongoose';
import { tellAccount, tellAgencyVisitors } from '../../../infrastructure/realtime/rooms';
import Agency, { type IAgency } from '../../../models/Agency';
import User, { type IUser } from '../../../models/User';
import { recalculateAgencyAttributes } from '../../../services/agencyAttributeSyncService';
import { settleYearOf, syncAccountPlan } from '../../billing';
import { endCodePlan } from '../infrastructure/codePlans';
import { unlinkAccount } from '../infrastructure/accountLink';
import { freeCode, removeMember } from '../infrastructure/seats';
import { settleSeats } from './settleSeats';

/** What is left of somebody's account after they left: their own plan, or the free one. */
export interface AfterLeaving { planEnded: boolean; user: HydratedDocument<IUser> | null }

/** The plan as the open page shows it. */
export const shownPlan = (user: IUser | null) => (user?.subscription ? {
  tier: user.subscription.tier, status: user.subscription.status, listingsLimit: user.subscription.listingsLimit,
  savedSearchesLimit: user.subscription.savedSearchesLimit, promotionCoupons: user.subscription.promotionCoupons, expiresAt: user.subscription.expiresAt,
} : undefined);

const TOLD: Record<'left' | 'removed' | 'moved', (agency: string) => string> = {
  left: (agency) => `You have left ${agency}`,
  removed: (agency) => `You have been removed from ${agency}.`,
  moved: (agency) => `You have left ${agency}`,
};

/** Puts one account right after its membership ended: what the agency gave ends, what they paid for stays. */
export const releaseAccount = async (userId: unknown): Promise<AfterLeaving['user']> => {
  await settleYearOf(userId);
  const user = await User.findById(userId);
  if (!user) return null;
  await unlinkAccount(user);
  await syncAccountPlan(user, new Date(), null);
  // Their listings of the agency are their own now, so the time to choose which stay starts today
  if (!user.subscription || user.subscription.tier === 'free') user.planEndedAt = new Date();
  await user.save();
  return user;
};

/** The one way out of an agency: leaving, being removed, joining another one, or no plan and no seat. */
export const endMembership = async (
  agency: Pick<IAgency, '_id' | 'name'>, userId: Types.ObjectId | string, how: 'left' | 'removed' | 'moved',
): Promise<AfterLeaving | null> => {
  if (!(await removeMember(agency._id, userId))) return null;
  await freeCode(agency._id, userId);
  const planEnded = await endCodePlan(userId, 'Agent left the agency');
  const user = await releaseAccount(userId);
  await recalculateAgencyAttributes(agency._id as Types.ObjectId);

  const { totalAgents } = (await Agency.findById(agency._id).select('totalAgents').lean()) ?? {};
  tellAgencyVisitors(agency._id, { type: 'member-removed', agentId: String(userId), agentName: user?.name, totalAgents });
  tellAccount(userId, { type: 'agency-left', message: TOLD[how](agency.name), user: { id: String(userId), agencyId: null, agencyName: 'Independent Agent' }, subscriptionRevoked: planEnded, subscription: shownPlan(user) });
  tellAccount(userId, { type: 'plan-changed' });
  // Somebody who was waiting may have the seat
  await settleSeats(agency._id);
  return { planEnded, user };
};
