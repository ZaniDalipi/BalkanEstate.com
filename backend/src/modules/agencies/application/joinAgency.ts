import type { HydratedDocument } from 'mongoose';
import { tellAccount, tellAgencyVisitors } from '../../../infrastructure/realtime/rooms';
import Agency, { type IAgency } from '../../../models/Agency';
import AgencyJoinRequest from '../../../models/AgencyJoinRequest';
import User, { type IUser } from '../../../models/User';
import { syncAgentAttributesToAgency } from '../../../services/agencyAttributeSyncService';
import { AppError } from '../../../shared/http';
import { requireJoinable } from '../../agencyAccess';
import { heldPlans, ownPro, syncAccountPlan } from '../../billing';
import { linkAccount } from '../infrastructure/accountLink';
import { endCodePlan, startCodePlan } from '../infrastructure/codePlans';
import { addMember, claimCode, freeCode, removeMember, seatsOfPlan } from '../infrastructure/seats';
import { endMembership } from './endMembership';
import { tellAboutJoin } from './tellAboutJoin';

export type JoinedWith = 'invitation' | 'request' | 'code';
export interface Joined { agency: IAgency; user: HydratedDocument<IUser>; /** The code itself was needed; an agent with Pro keeps it for the next one. */ usedCode: boolean }

const hasOwnPro = async (userId: unknown): Promise<boolean> => !!ownPro(await heldPlans(userId, false));

/** An agency takes agents who pay for Pro themselves, or who have one of its codes. */
export const requirePro = async (userId: unknown): Promise<void> => {
  if (await hasOwnPro(userId)) return;
  throw AppError.forbidden('PRO_REQUIRED', 'Pro subscription required to join an agency. Get Pro, or ask the agency for an agent code.');
};

/** Somebody is in one agency at a time. */
export const leaveOthers = async (userId: string, stayIn: unknown): Promise<void> => {
  const others = await Agency.find({ _id: { $ne: stayIn }, ownerId: { $ne: userId }, $or: [{ agents: userId }, { admins: userId }] }).select('name');
  for (const other of others) await endMembership(other, userId, 'moved');
};

const takeCode = async (agency: IAgency, userId: string, code: string): Promise<void> => {
  if (await claimCode(agency._id, code, userId, await seatsOfPlan())) return;
  const left = await Agency.exists({ _id: agency._id, agentCoupons: { $elemMatch: { code, status: 'available' } } });
  if (left) throw AppError.conflict('NO_SEAT', 'All seats of this agency are taken. Ask the agency, or join with Pro.');
  throw AppError.badRequest('COUPON_ALREADY_USED', 'This coupon has already been used', 'couponCode');
};

const codeEnds = (agency: IAgency, code: string): Date => {
  const until = new Date(agency.subscription.expiresAt);
  const own = agency.agentCoupons.find((one) => one.code === code)?.expiresAt;
  return own && new Date(own) < until ? new Date(own) : until;
};

const enter = async (agency: IAgency, userId: string, code?: string): Promise<{ joined: IAgency; user: HydratedDocument<IUser> }> => {
  if (code) await startCodePlan(userId, code, codeEnds(agency, code));
  const [joined, user] = [await addMember(agency._id, userId, code), await User.findById(userId)];
  if (!joined || !user) throw AppError.notFound('Agency not found');
  await linkAccount(user, joined, code);
  await syncAccountPlan(user, new Date(), joined);
  await user.save();
  return { joined, user };
};

/**
 * The one way into an agency. A plan somebody pays for is never changed by it:
 * only a code gives a plan, as a record of its own that ends with the membership.
 */
export const joinAgency = async (agency: IAgency, userId: string, how: JoinedWith, code?: string): Promise<Joined> => {
  await requireJoinable(agency, userId);
  const usedCode = how === 'code' && !!code && !(await hasOwnPro(userId));
  if (!usedCode && how !== 'code') await requirePro(userId);
  if (usedCode) await takeCode(agency, userId, code);
  try {
    await leaveOthers(userId, agency._id);
    const { joined, user } = await enter(agency, userId, usedCode ? code : undefined);
    await AgencyJoinRequest.updateMany({ agentId: userId, status: 'pending' }, { $set: { status: 'rejected', respondedAt: new Date() } });
    await syncAgentAttributesToAgency(joined, userId);
    tellAgencyVisitors(joined._id, { type: 'member-added', agentId: userId, agentName: user.name });
    tellAccount(userId, {
      type: 'agency-joined', message: `You are now in ${joined.name}!`, user: { id: userId, agencyId: String(joined._id), agencyName: joined.name },
      agency: { id: String(joined._id), name: joined.name, logo: joined.logo, city: joined.city, country: joined.country },
    });
    tellAccount(userId, { type: 'plan-changed' });
    await tellAboutJoin(joined, user, usedCode ? code : undefined);
    return { agency: joined, user, usedCode };
  } catch (error) {
    if (usedCode) {
      // Nothing half done: the code works again and nobody is in without a plan
      await freeCode(agency._id, userId);
      await endCodePlan(userId, 'Joining failed');
      await removeMember(agency._id, userId);
    }
    throw error;
  }
};
