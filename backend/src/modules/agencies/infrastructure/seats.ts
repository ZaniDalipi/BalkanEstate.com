import type { PipelineStage, Types } from 'mongoose';
import Agency, { type IAgency } from '../../../models/Agency';
import { recordSecurityEvent } from '../../../infrastructure/audit/securityEvents';
import Product from '../../../models/Product';
import { AGENCY_PLAN_ID } from '../../billing/domain/agencyYear';
import { DEFAULT_SEATS } from '../domain/seats';

/** Steps on an agency's seats that two requests can do at the same moment: each is one update with its own check. */

/** A plan saved without a number has 0 there, which means the usual number and not "no agents". */
export const seatsOfPlan = async (): Promise<number> =>
  (await Product.findOne({ productId: AGENCY_PLAN_ID }).select('agentCoupons').lean())?.agentCoupons || DEFAULT_SEATS;

const count = (input: string, as: string, cond: unknown[]) => ({ $size: { $filter: { input: { $ifNull: [input, []] }, as, cond: { $and: cond } } } });

/** The same count as `seatsTaken`, in the database. */
export const seatIsFree = (seats: number) => ({
  $lt: [{ $add: [
    count('$agentCoupons', 'c', [{ $eq: ['$$c.status', 'used'] }, { $in: ['$$c.usedBy', '$agents'] }]),
    count('$agentDetails', 'd', [{ $eq: ['$$d.isActive', true] }, { $gt: ['$$d.seat', null] }, { $in: ['$$d.userId', '$agents'] }]),
  ] }, seats],
});

const isActive = (userId: unknown, extra: Record<string, unknown> = {}) => ({ agentDetails: { $elemMatch: { userId, isActive: true, ...extra } } });

/** True when they have a seat after it, whether it was taken now or before. */
export const takeSeat = async (agencyId: unknown, userId: Types.ObjectId, seats: number, now: Date): Promise<boolean> => {
  const result = await Agency.updateOne(
    { _id: agencyId, agents: userId, ...isActive(userId, { seat: { $exists: false } }), $expr: seatIsFree(seats) },
    // Named, not `$`: with two lists in the condition `$` may be the place in the other one
    { $set: { 'agentDetails.$[one].seat': now }, $unset: { 'agentDetails.$[one].leaveBy': 1 } },
    { arrayFilters: [{ 'one.userId': userId, 'one.isActive': true }] },
  );
  return result.modifiedCount === 1 || !!(await Agency.exists({ _id: agencyId, ...isActive(userId, { seat: { $exists: true } }) }));
};

/** They have a plan now: the seat and the notice are over. */
export const clearSeat = (agencyId: unknown, userId: unknown) => Agency.updateOne(
  { _id: agencyId, $or: [isActive(userId, { seat: { $exists: true } }), isActive(userId, { leaveBy: { $exists: true } })] },
  { $unset: { 'agentDetails.$[one].seat': 1, 'agentDetails.$[one].leaveBy': 1 } },
  { arrayFilters: [{ 'one.userId': userId }] },
);

export const setLeaveBy = async (agencyId: unknown, userId: unknown, leaveBy: Date): Promise<boolean> => {
  const result = await Agency.updateOne(
    { _id: agencyId, ...isActive(userId, { seat: { $exists: false }, leaveBy: { $exists: false } }) }, { $set: { 'agentDetails.$.leaveBy': leaveBy } },
  );
  return result.modifiedCount === 1;
};

/** Notices stand still while the agency has no plan, and start again with the next one. */
export const clearNotices = (agencyId: unknown) => Agency.updateOne({ _id: agencyId }, { $unset: { 'agentDetails.$[].leaveBy': 1 } });

/** A code brings in one person: it is used, and they are on the team, in one step. */
export const claimCode = async (agencyId: unknown, code: string, userId: string, seats: number): Promise<boolean> => {
  const now = new Date();
  const result = await Agency.updateOne(
    { _id: agencyId, agentCoupons: { $elemMatch: { code, status: 'available', expiresAt: { $gt: now } } }, $expr: seatIsFree(seats) },
    {
      $set: { 'agentCoupons.$[one].status': 'used', 'agentCoupons.$[one].usedBy': userId, 'agentCoupons.$[one].usedAt': now },
      $addToSet: { agents: userId },
    },
    { arrayFilters: [{ 'one.code': code }] },
  );
  const claimed = result.modifiedCount === 1;
  recordSecurityEvent({ type: claimed ? 'promo.redeemed' : 'promo.refused', userId, details: { kind: 'agent_coupon', agencyId: String(agencyId) } });
  return claimed;
};

/** Their seat becomes one with a code, in one step: a second request finds no seat to change. */
export const seatToCode = async (agencyId: unknown, userId: unknown, code: IAgency['agentCoupons'][number]): Promise<boolean> => {
  const result = await Agency.updateOne(
    { _id: agencyId, ...isActive(userId, { seat: { $exists: true } }) },
    { $push: { agentCoupons: code }, $set: { 'agentDetails.$.couponCode': code.code }, $unset: { 'agentDetails.$.seat': 1, 'agentDetails.$.leaveBy': 1 } },
  );
  return result.modifiedCount === 1;
};

/** The same with a code they enter themselves: it is used up for the seat they already have. */
export const claimCodeForSeat = async (agencyId: unknown, userId: string, code: string): Promise<boolean> => {
  const now = new Date();
  const result = await Agency.updateOne(
    { _id: agencyId, agentCoupons: { $elemMatch: { code, status: 'available', expiresAt: { $gt: now } } }, ...isActive(userId, { seat: { $exists: true } }) },
    {
      $set: { 'agentCoupons.$[one].status': 'used', 'agentCoupons.$[one].usedBy': userId, 'agentCoupons.$[one].usedAt': now, 'agentDetails.$[me].couponCode': code },
      $unset: { 'agentDetails.$[me].seat': 1, 'agentDetails.$[me].leaveBy': 1 },
    },
    { arrayFilters: [{ 'one.code': code }, { 'me.userId': userId, 'me.isActive': true }] },
  );
  return result.modifiedCount === 1;
};

/** The code somebody joined with can be used by the next one. */
export const freeCode = async (agencyId: unknown, userId: unknown): Promise<boolean> => {
  const result = await Agency.updateOne(
    { _id: agencyId, agentCoupons: { $elemMatch: { status: 'used', usedBy: userId } } },
    { $set: { 'agentCoupons.$[one].status': 'available' }, $unset: { 'agentCoupons.$[one].usedBy': 1, 'agentCoupons.$[one].usedAt': 1 } },
    { arrayFilters: [{ 'one.usedBy': userId }] },
  );
  return result.modifiedCount === 1;
};

export const stopCode = async (agencyId: unknown, code: string): Promise<boolean> => {
  const result = await Agency.updateOne(
    { _id: agencyId, agentCoupons: { $elemMatch: { code, status: 'available' } } }, { $set: { 'agentCoupons.$.status': 'expired' } },
  );
  return result.modifiedCount === 1;
};

const countMembers: PipelineStage.Set = { $set: { totalAgents: { $size: '$agents' }, 'stats.totalAgents': { $size: '$agents' } } };

/** Puts somebody on the team, with one record of it. */
export const addMember = async (agencyId: unknown, userId: unknown, couponCode?: string): Promise<IAgency | null> => {
  await Agency.updateOne({ _id: agencyId }, { $addToSet: { agents: userId } });
  await Agency.updateOne({ _id: agencyId }, [countMembers] as never);
  await ensureRecord(agencyId, userId, couponCode, true);
  return Agency.findById(agencyId);
};

/** Members from before records were kept have none. */
export const ensureRecord = async (agencyId: unknown, userId: unknown, couponCode?: string, joinsNow = false): Promise<void> => {
  const code = couponCode ? { couponCode } : {};
  if (await Agency.exists({ _id: agencyId, ...isActive(userId) })) return;
  const again = joinsNow ? await Agency.updateOne(
    { _id: agencyId, 'agentDetails.userId': userId },
    { $set: { 'agentDetails.$.isActive': true, 'agentDetails.$.joinedAt': new Date(), ...(couponCode ? { 'agentDetails.$.couponCode': couponCode } : {}) },
      $unset: { 'agentDetails.$.leftAt': 1, 'agentDetails.$.seat': 1, 'agentDetails.$.leaveBy': 1, ...(couponCode ? {} : { 'agentDetails.$.couponCode': 1 }) } },
  ) : null;
  if (again?.modifiedCount) return;
  await Agency.updateOne(
    { _id: agencyId, agentDetails: { $not: { $elemMatch: { userId, isActive: true } } } },
    { $push: { agentDetails: { userId, joinedAt: new Date(), isActive: true, ...code } } },
  );
};

/** Takes somebody off the team; false when they were not on it any more. */
export const removeMember = async (agencyId: unknown, userId: unknown, now = new Date()): Promise<boolean> => {
  const removed = await Agency.updateOne({ _id: agencyId, $or: [{ agents: userId }, { admins: userId }] }, { $pull: { agents: userId, admins: userId } });
  if (removed.modifiedCount === 0) return false;
  await Agency.updateOne({ _id: agencyId }, [countMembers] as never);
  await Agency.updateOne(
    { _id: agencyId },
    { $set: { 'agentDetails.$[one].isActive': false, 'agentDetails.$[one].leftAt': now }, $unset: { 'agentDetails.$[one].seat': 1, 'agentDetails.$[one].leaveBy': 1 } },
    { arrayFilters: [{ 'one.userId': userId, 'one.isActive': true }] },
  );
  return true;
};
