import Agency, { type IAgency } from '../../../models/Agency';
import User from '../../../models/User';
import { createNotificationWithPush } from '../../../services/engagementService';
import { AppError } from '../../../shared/http';
import { agencyLogger } from '../../../utils/logger';
import { agencyRoleOf, canRemoveMember, isManager } from '../../agencyAccess';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { endMembership, releaseAccount, type AfterLeaving } from './endMembership';

const notify = (input: Parameters<typeof createNotificationWithPush>[0]): void => {
  createNotificationWithPush(input).catch((error: unknown) => agencyLogger.error('Telling about a member who left failed:', error instanceof Error ? error.message : error));
};

const keptPlan = (planEnded: boolean): string => (planEnded ? ' The agent plan from the agency has ended, and its code can be used again.' : '');

/** An account that still names an agency which is gone, or which does not list it. */
const clearOldLink = async (userId: string): Promise<{ agencyName: string } & AfterLeaving> => {
  const user = await User.findById(userId).select('agencyId agencyName').lean();
  if (!user?.agencyId) throw AppError.badRequest('NOT_A_MEMBER', 'You are not part of any agency');
  return { agencyName: user.agencyName ?? 'the agency', planEnded: false, user: await releaseAccount(userId) };
};

/** An agent leaves by themselves. */
export const leaveAgency = async (userId: string): Promise<{ agencyName: string } & AfterLeaving> => {
  const agency = await memberAgencyOf(userId);
  if (!agency) return clearOldLink(userId);
  if (String(agency.ownerId) === userId) {
    throw AppError.forbidden('OWNS_AGENCY', 'Agency owners cannot leave their own agency. Please transfer ownership or delete the agency first.');
  }
  const after = await endMembership(agency, userId, 'left');
  if (!after) return clearOldLink(userId);
  const name = after.user?.name || 'An agent';
  notify({
    userId: agency.ownerId, type: 'agent_left_agency', title: 'Agent Left Agency', message: `${name} has left ${agency.name}.${keptPlan(after.planEnded)}`,
    icon: 'user-minus', priority: 'normal',
    data: {
      agencyId: String(agency._id), agencySlug: agency.slug, agencyName: agency.name, agentName: name, agentEmail: after.user?.email,
      subscriptionRevoked: after.planEnded, actionUrl: `/agencies/${agency.slug || agency._id}`, actionLabel: 'View Agency',
    },
  });
  return { agencyName: agency.name, ...after };
};

const requireRemovable = (agency: IAgency, byUserId: string, agentId: string): void => {
  const removable = canRemoveMember(agency, byUserId, agentId);
  if (removable.allowed) return;
  // Only somebody who runs the agency learns who is in it
  if (isManager(agencyRoleOf(agency, byUserId)) && agencyRoleOf(agency, agentId) === null) throw AppError.badRequest('NOT_A_MEMBER', removable.reason);
  throw AppError.forbidden('NOT_ALLOWED', removable.reason);
};

/** The owner, or an admin, takes somebody off the team. */
export const removeAgent = async (agencyId: string, byUserId: string, agentId: string): Promise<AfterLeaving> => {
  const agency = await Agency.findById(agencyId);
  if (!agency) throw AppError.notFound('Agency not found');
  requireRemovable(agency, byUserId, agentId);
  const after = await endMembership(agency, agentId, 'removed');
  // Somebody else took them off in the same moment
  if (!after) throw AppError.badRequest('NOT_A_MEMBER', 'This agent is not part of your agency');
  notify({
    userId: agentId, type: 'agent_left_agency', title: 'Removed from Agency', icon: 'user-minus', priority: 'high',
    message: `You have been removed from ${agency.name}.${after.planEnded ? ' Your agent plan from the agency has ended.' : ' Your own plan stays as it is.'}`,
    data: { agencyId: String(agency._id), agencyName: agency.name, subscriptionRevoked: after.planEnded },
  });
  return after;
};
