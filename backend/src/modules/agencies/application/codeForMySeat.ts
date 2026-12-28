import Agency, { type IAgency } from '../../../models/Agency';
import { AppError } from '../../../shared/http';
import { agencyRoleOf } from '../../agencyAccess';
import { agencyPlanRuns, heldPlans } from '../../billing';
import { standingOf } from '../domain/memberStanding';
import { claimCodeForSeat } from '../infrastructure/seats';
import type { Joined } from './joinAgency';
import { planForSeat } from './planForSeat';
import { settleSeats } from './settleSeats';

/** On the team, but their Pro ended and they have no agent plan. */
export const hasSeatWithoutPlan = async (agency: IAgency, userId: string): Promise<boolean> => {
  if (!agencyPlanRuns(agency) || agencyRoleOf(agency, userId) === null) return false;
  const standing = standingOf({ isOwner: String(agency.ownerId) === userId, plans: await heldPlans(userId, true) });
  return standing === 'waiting';
};

/** They enter one of their agency's codes: it is used for the seat they have, not for a second one. */
export const codeForMySeat = async (found: IAgency, userId: string, code: string): Promise<Joined> => {
  // Somebody who waits takes a seat first, if one is free
  await settleSeats(found._id);
  if (!(await claimCodeForSeat(found._id, userId, code))) {
    const left = await Agency.exists({ _id: found._id, agentCoupons: { $elemMatch: { code, status: 'available' } } });
    throw left
      ? AppError.conflict('NO_SEAT', 'All seats of this agency are taken. Ask the agency, or get Pro.')
      : AppError.badRequest('COUPON_ALREADY_USED', 'This code does not work any more. Ask the agency for another one.', 'couponCode');
  }
  const agency = (await Agency.findById(found._id)) ?? found;
  const user = await planForSeat(agency, userId, code, new Date(agency.subscription.expiresAt));
  if (!user) throw AppError.notFound('User not found');
  return { agency, user, usedCode: true };
};
