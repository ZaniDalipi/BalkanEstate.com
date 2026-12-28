import { ENTERPRISE_TIER_LIMITS } from '../../../config/subscriptionConstants';
import Agency, { type IAgency } from '../../../models/Agency';
import Product from '../../../models/Product';
import User, { type IUser } from '../../../models/User';
import { sendAgentRegistrationCouponsEmail, sendEnterpriseWelcomeEmail } from '../../../services/emailService';
import { agencyLogger } from '../../../utils/logger';
import { AGENCY_AGENT_PRODUCT_ID, agencyAgentListingLimit } from '../../../utils/planListingLimit';
import { AGENCY_PLAN_ID } from '../../billing';
import { unusedCodes } from '../domain/seats';

/** The owner's first emails: the codes for their agents, and what the plan has. Says whether they went out. */
export const welcomeAgency = async (agency: IAgency, owner: Pick<IUser, 'email' | 'name'>): Promise<boolean> => {
  const to = { email: owner.email, ownerName: owner.name || 'Agency Owner', agencyName: agency.name };
  const codes = unusedCodes(agency).map(({ code, expiresAt }) => ({ code, expiresAt }));
  const limits = ENTERPRISE_TIER_LIMITS;
  try {
    const [plan, agentPlan] = await Promise.all([
      Product.findOne({ productId: AGENCY_PLAN_ID }).lean(), Product.findOne({ productId: AGENCY_AGENT_PRODUCT_ID }).lean(),
    ]);
    if (codes.length > 0) await sendAgentRegistrationCouponsEmail({ ...to, coupons: codes, agentListingsLimit: agencyAgentListingLimit(agentPlan) });
    await sendEnterpriseWelcomeEmail({
      ...to, agentCoupons: codes.length, teamMembersLimit: plan?.teamMembersLimit || limits.TEAM_MEMBERS, listingsLimit: plan?.listingsLimit || limits.LISTINGS,
      promotionCoupons: {
        total: plan?.promotionCoupons || limits.PROMOTION_COUPONS, premium: plan?.premiumCoupons || limits.PREMIUM_COUPONS,
        highlighted: plan?.highlightedCoupons || limits.HIGHLIGHTED_COUPONS, featured: plan?.featuredCoupons || limits.FEATURED_COUPONS,
      },
    });
    return true;
  } catch (error) {
    agencyLogger.error('Welcoming a new agency failed:', error instanceof Error ? error.message : error);
    return false;
  }
};

/** After the agency plan was bought. Somebody who has no agency yet is welcomed when they make it. */
export const welcomeOwnAgency = async (ownerId: unknown): Promise<void> => {
  const [agency, owner] = await Promise.all([Agency.findOne({ ownerId }), User.findById(ownerId).select('email name')]);
  if (agency && owner) await welcomeAgency(agency, owner);
};
