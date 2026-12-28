import Agency, { type IAgency } from '../../../models/Agency';
import { AppError } from '../../../shared/http';
import { agencyPlanRuns } from '../../billing';
import { codesToMake, seatsTaken, unusedCodes } from '../domain/seats';
import { makeCodes } from '../infrastructure/codes';
import { seatsOfPlan } from '../infrastructure/seats';

const requireRoom = (agency: IAgency, seats: number): void => {
  if (codesToMake(agency, seats) > 0) return;
  const [taken, unused] = [seatsTaken(agency), unusedCodes(agency).length];
  throw new AppError(400, 'MAX_COUPONS_REACHED', `All ${seats} seats are in use: ${taken} by agents and ${unused} by codes nobody has used yet. Remove an agent to free a seat.`,
    undefined, { currentCoupons: unused, seatsTaken: taken, maxAllowed: seats });
};

/** The owner makes the codes that are missing: one for each seat nobody has. */
export const makeAgentCodes = async (agencyId: string, byUserId: string) => {
  const agency = await Agency.findById(agencyId);
  if (!agency) throw AppError.notFound('Agency not found');
  if (String(agency.ownerId) !== byUserId) throw AppError.forbidden('OWNER_ONLY', 'Only agency owner can generate coupon codes');
  if (!agencyPlanRuns(agency)) throw AppError.forbidden('SUBSCRIPTION_INACTIVE', 'Agency subscription must be active to generate coupons');
  const seats = await seatsOfPlan();
  requireRoom(agency, seats);
  const codes = (await makeCodes(agencyId, seats)).map(({ code, expiresAt }) => ({ code, expiresAt }));
  const after = (await Agency.findById(agencyId)) ?? agency;
  return { codes, totalAvailable: unusedCodes(after).length };
};
