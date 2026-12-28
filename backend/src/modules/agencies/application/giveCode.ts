import Agency, { type IAgency } from '../../../models/Agency';
import Product from '../../../models/Product';
import { AppError } from '../../../shared/http';
import { AGENCY_AGENT_PRODUCT_ID, agencyAgentListingLimit } from '../../../utils/planListingLimit';
import { agencyRoleOf, memberRecord } from '../../agencyAccess';
import { agencyPlanRuns, heldPlans } from '../../billing';
import { standingOf } from '../domain/memberStanding';
import { messages } from '../domain/messages';
import { newCode } from '../infrastructure/codes';
import { seatToCode } from '../infrastructure/seats';
import { tell } from '../infrastructure/tell';
import { planForSeat } from './planForSeat';
import { settleSeats } from './settleSeats';

const refuse = (code: string, message: string): never => { throw AppError.conflict(code, message); };

/** An agent whose Pro ended has a seat; the owner turns it into a full agent plan. */
export const giveCode = async (agencyId: string, byUserId: unknown, memberId: string): Promise<IAgency> => {
  const found = await Agency.findById(agencyId);
  if (!found) throw AppError.notFound('Agency not found');
  if (agencyRoleOf(found, byUserId) !== 'owner') throw AppError.forbidden('OWNER_ONLY', 'Only the agency owner can give an agent code');
  if (!agencyPlanRuns(found)) throw AppError.forbidden('AGENCY_SUBSCRIPTION_INACTIVE', 'Your agency plan has ended. Renew it first.');
  if (agencyRoleOf(found, memberId) === null) throw AppError.badRequest('NOT_A_MEMBER', 'This agent is not part of your agency');

  // Somebody who waits takes a seat first, if one is free
  await settleSeats(agencyId);
  const agency = (await Agency.findById(agencyId)) ?? found;
  const standing = standingOf({ isOwner: String(agency.ownerId) === memberId, plans: await heldPlans(memberId, true), seat: memberRecord(agency.agentDetails, memberId)?.seat });
  if (standing === 'code') refuse('ALREADY_HAS_CODE', 'This agent already has an agent plan from your agency');
  if (standing === 'owner' || standing === 'pro') refuse('HAS_OWN_PLAN', 'This agent has a plan of their own and needs no code');
  if (standing === 'waiting') refuse('NO_SEAT', 'All seats are taken. Remove an agent with a code first, or ask this agent to get Pro.');

  const code = newCode(agency, { status: 'used', usedBy: memberId as never, usedAt: new Date() });
  if (!(await seatToCode(agency._id, memberId, code))) refuse('ALREADY_HAS_CODE', 'This agent already has an agent plan from your agency');
  await planForSeat(agency, memberId, code.code, new Date(agency.subscription.expiresAt));
  const product = await Product.findOne({ productId: AGENCY_AGENT_PRODUCT_ID }).select('listingsLimit').lean();
  await tell(memberId, messages.gotCode(agency, agencyAgentListingLimit(product)));
  return (await Agency.findById(agencyId)) ?? agency;
};
