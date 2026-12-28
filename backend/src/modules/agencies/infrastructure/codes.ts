import Agency, { type IAgency } from '../../../models/Agency';
import { AppError } from '../../../shared/http';
import { codesToMake } from '../domain/seats';

type Code = IAgency['agentCoupons'][number];

export const newCode = (agency: IAgency, extra: Partial<Code> = {}): Code => ({
  code: agency.generateCouponCode(), generatedAt: new Date(), expiresAt: new Date(agency.subscription.expiresAt), status: 'available', ...extra,
} as Code);

/** Makes codes for every seat that is left. Two requests at once make them only once. */
export const makeCodes = async (agencyId: unknown, seats: number): Promise<Code[]> => {
  const agency = await Agency.findById(agencyId);
  if (!agency) throw AppError.notFound('Agency not found');
  const codes = Array.from({ length: codesToMake(agency, seats) }, () => newCode(agency));
  if (codes.length === 0) return [];
  const result = await Agency.updateOne(
    { _id: agencyId, agentCoupons: { $size: agency.agentCoupons.length } }, { $push: { agentCoupons: { $each: codes } } },
  );
  return result.modifiedCount === 1 ? codes : [];
};
