import type { IAgency } from '../../../models/Agency';
import User, { type IUser } from '../../../models/User';
import { sendAgencyNewMemberEmail, sendAgentJoinedAgencyEmail } from '../../../services/emailService';
import { createNotificationWithPush } from '../../../services/engagementService';
import { listingAllowanceOf } from '../../billing';
import { agencyLogger } from '../../../utils/logger';

type Joiner = Pick<IUser, '_id' | 'name' | 'email' | 'subscription'>;

const agencyData = (agency: IAgency) => ({
  agencyId: String(agency._id), agencySlug: agency.slug, agencyName: agency.name, actionUrl: `/agencies/${agency.slug || agency._id}`, actionLabel: 'View Agency',
});

const notify = async (agency: IAgency, user: Joiner, code?: string): Promise<void> => {
  const name = user.name || 'An agent';
  await createNotificationWithPush({
    userId: agency.ownerId, type: code ? 'agency_coupon_redeemed' : 'agent_joined_agency', title: code ? 'Agent Coupon Redeemed' : 'New Agent Joined',
    message: `${name} has joined ${agency.name}${code ? ` using coupon ${code}` : ''}.`, icon: code ? 'ticket' : 'user-plus', priority: 'normal',
    data: { ...agencyData(agency), agentName: name, agentEmail: user.email, couponCode: code, totalAgents: agency.agents.length },
  });
  await createNotificationWithPush({
    userId: String(user._id), type: 'agency_join_welcome', title: `Welcome to ${agency.name}!`, icon: 'building', priority: 'normal',
    message: code
      ? `You have joined ${agency.name} with an agent plan. You post from the agency's listings, and can also post as a private seller.`
      : `You have joined ${agency.name} and keep your own plan. You post from the agency's listings, and can also post as a private seller.`,
    data: agencyData(agency),
  });
};

const mail = async (agency: IAgency, user: Joiner, code?: string): Promise<void> => {
  const { own } = await listingAllowanceOf(user);
  await sendAgentJoinedAgencyEmail({
    agentEmail: user.email, agentName: user.name || 'Agent', agencyName: agency.name, agencyId: String(agency._id),
    subscriptionTier: user.subscription.tier, listingsLimit: own.limit, expiresAt: user.subscription.expiresAt ?? agency.subscription.expiresAt,
  });
  const owner = await User.findById(agency.ownerId).select('email name').lean();
  if (!owner) return;
  await sendAgencyNewMemberEmail({
    ownerEmail: owner.email, ownerName: owner.name || 'Agency Owner', newAgentName: user.name || 'Agent', newAgentEmail: user.email,
    agencyName: agency.name, agencyId: String(agency._id), couponCode: code ?? '', totalAgents: agency.agents.length,
  });
};

/** The agent and the owner hear about it. Joining never fails because of a message. */
export const tellAboutJoin = async (agency: IAgency, user: Joiner, code?: string): Promise<void> => {
  for (const send of [notify, mail]) {
    await send(agency, user, code).catch((error: unknown) => agencyLogger.error('Telling about a new agent failed:', error instanceof Error ? error.message : error));
  }
};
