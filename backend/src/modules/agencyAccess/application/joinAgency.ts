import Agency, { type IAgency } from '../../../models/Agency';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import { AppError } from '../../../shared/http';
import { agencyPlanRuns } from '../../billing/domain/agencyYear';

/** Checks and database steps shared by every way into an agency. */

export const requireJoinable = async (agency: IAgency, userId: string): Promise<void> => {
  if (!agencyPlanRuns(agency)) {
    throw AppError.forbidden('AGENCY_SUBSCRIPTION_INACTIVE', 'Agency subscription is no longer active. Nobody can join it at the moment.');
  }
  if (String(agency.ownerId) === userId || agency.agents.some((id) => String(id) === userId)) {
    throw AppError.badRequest('ALREADY_MEMBER', 'You are already a member of this agency');
  }
  if (await Agency.exists({ ownerId: userId })) {
    throw AppError.forbidden('OWNS_AGENCY', 'Agency owners cannot join another agency. Transfer or delete your own agency first.');
  }
};

/** Somebody is in one agency at a time; its admin rights end with the membership. */
export const leaveOtherAgencies = async (userId: string, stayIn: unknown): Promise<void> => {
  const others = await Agency.find({ _id: { $ne: stayIn }, ownerId: { $ne: userId }, $or: [{ agents: userId }, { admins: userId }] });
  for (const agency of others) {
    agency.agents = agency.agents.filter((id) => String(id) !== userId);
    agency.admins = agency.admins?.filter((id) => String(id) !== userId);
    agency.totalAgents = agency.agents.length;
    await agency.save();
  }
};

/** Takes an invitation coupon in one database step, so it brings in one person only. */
export const claimAgentCoupon = async (agencyId: unknown, code: string, userId: string): Promise<boolean> => {
  const now = new Date();
  const result = await Agency.updateOne(
    { _id: agencyId, agentCoupons: { $elemMatch: { code, status: 'available', expiresAt: { $gt: now } } } },
    { $set: { 'agentCoupons.$.status': 'used', 'agentCoupons.$.usedBy': userId, 'agentCoupons.$.usedAt': now } },
  );
  const claimed = result.modifiedCount === 1;
  recordSecurityEvent({ type: claimed ? 'promo.redeemed' : 'promo.refused', userId, details: { kind: 'agent_coupon', agencyId: String(agencyId) } });
  return claimed;
};

export const releaseAgentCoupon = async (agencyId: unknown, code: string, userId: string): Promise<void> => {
  await Agency.updateOne(
    { _id: agencyId, agentCoupons: { $elemMatch: { code, status: 'used', usedBy: userId } } },
    { $set: { 'agentCoupons.$.status': 'available' }, $unset: { 'agentCoupons.$.usedBy': 1, 'agentCoupons.$.usedAt': 1 } },
  );
};
