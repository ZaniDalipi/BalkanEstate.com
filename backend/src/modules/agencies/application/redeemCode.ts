import Agency, { type IAgency } from '../../../models/Agency';
import User from '../../../models/User';
import { AppError } from '../../../shared/http';
import { agencyByInvitationCode } from '../../agencyAccess';
import { countUnknownCode, refuseGuessers } from '../../promotions';
import { joinAgency, requirePro, type Joined } from './joinAgency';
import { codeForMySeat, hasSeatWithoutPlan } from './codeForMySeat';

/** The agency's prefix and eight letters or digits. */
const CODE = /^[A-Z0-9]{2,6}-[A-Z0-9]{8}$/;

export const requireAgent = async (userId: string): Promise<void> => {
  const user = await User.findById(userId).select('role').lean();
  if (!user) throw AppError.notFound('User not found');
  if (user.role !== 'agent') throw AppError.forbidden('AGENTS_ONLY', 'Only agents can join agencies');
};

export const readAgentCode = (raw: unknown): string => {
  const code = typeof raw === 'string' ? raw.trim().toUpperCase() : '';
  if (!code) throw AppError.badRequest('MISSING_COUPON_CODE', 'Coupon code is required', 'couponCode');
  if (!CODE.test(code)) throw AppError.badRequest('INVALID_COUPON_FORMAT', 'Invalid coupon code format', 'couponCode');
  return code;
};

const requireUsable = async (agency: IAgency, code: string): Promise<void> => {
  const coupon = agency.agentCoupons.find((one) => one.code === code);
  if (coupon?.status === 'used') throw AppError.badRequest('COUPON_ALREADY_USED', 'This coupon has already been used', 'couponCode');
  if (coupon?.status !== 'available' || !(new Date(coupon.expiresAt) > new Date())) {
    await Agency.updateOne({ _id: agency._id, agentCoupons: { $elemMatch: { code, status: 'available' } } }, { $set: { 'agentCoupons.$.status': 'expired' } });
    throw AppError.badRequest('COUPON_EXPIRED', 'This coupon has expired', 'couponCode');
  }
};

/** An agent code: brings somebody in and gives them the agency's agent plan. */
export const joinWithCode = async (userId: string, raw: unknown): Promise<Joined> => {
  const code = readAgentCode(raw);
  await refuseGuessers(userId);
  const agency = await Agency.findOne({ 'agentCoupons.code': code });
  if (!agency) {
    await countUnknownCode(userId);
    throw new AppError(404, 'INVALID_COUPON', 'Invalid coupon code', 'couponCode');
  }
  // An agency without a plan explains more than its codes, which ended with it
  if (agency.isSubscriptionActive()) await requireUsable(agency, code);
  await requireAgent(userId);
  if (await hasSeatWithoutPlan(agency, userId)) return codeForMySeat(agency, userId, code);
  return joinAgency(agency, userId, 'code', code);
};

/** The agency's own invitation code: opens the door, but gives no plan. */
export const joinWithInvitation = async (userId: string, invitationCode: unknown, agencyId?: unknown): Promise<Joined> => {
  await requireAgent(userId);
  await requirePro(userId);
  const agency = await agencyByInvitationCode(invitationCode, userId);
  if (!agency) throw AppError.notFound('Invalid invitation code');
  if (agencyId && String(agency._id) !== String(agencyId)) {
    throw AppError.badRequest('OTHER_AGENCY', 'This invitation code does not belong to the selected agency. Please verify the code and try again.', 'invitationCode');
  }
  return joinAgency(agency, userId, 'invitation');
};
