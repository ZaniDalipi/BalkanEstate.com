import type { Types } from 'mongoose';
import { tellAccount } from '../../../infrastructure/realtime/rooms';
import Agency, { type IAgency } from '../../../models/Agency';
import User from '../../../models/User';
import { memberRecord } from '../../agencyAccess';
import { agencyPlanRuns, heldPlans, planNumbers, syncAccountPlan } from '../../billing';
import { standingOf, type Standing } from '../domain/memberStanding';
import { messages } from '../domain/messages';
import { codeOf, codesWithoutSeat, LEAVE_NOTICE_DAYS } from '../domain/seats';
import { endCodePlan } from '../infrastructure/codePlans';
import { clearSeat, ensureRecord, freeCode, seatsOfPlan, setLeaveBy, stopCode, takeSeat } from '../infrastructure/seats';
import { tell } from '../infrastructure/tell';
import { endMembership } from './endMembership';

interface Member { userId: Types.ObjectId; standing: Standing; seat?: Date; leaveBy?: Date; joinedAt: number }

/** Who has waited longest comes first, then who joined first. */
const byWaiting = (a: Member, b: Member): number =>
  Number(a.leaveBy ?? Infinity) - Number(b.leaveBy ?? Infinity) || a.joinedAt - b.joinedAt;

const membersOf = async (agency: IAgency, now: Date): Promise<Member[]> => {
  const ids = agency.agents.filter((id) => String(id) !== String(agency.ownerId));
  return Promise.all(ids.map(async (userId) => {
    const { seat, leaveBy, joinedAt } = memberRecord(agency.agentDetails, userId) ?? {};
    const standing = standingOf({ isOwner: false, plans: await heldPlans(userId, true, now), seat });
    return { userId, standing, seat, leaveBy, joinedAt: Number(joinedAt ?? 0) };
  }));
};

const nameOf = async (userId: unknown): Promise<string> => (await User.findById(userId).select('name').lean())?.name || 'An agent';

/** Somebody who pays for Pro needs no seat and no code; both are free for the next one. */
const freeSeatOfPro = async (agency: IAgency, member: Member): Promise<void> => {
  if (member.seat || member.leaveBy) await clearSeat(agency._id, member.userId);
  if (!codeOf(agency, member.userId)) return;
  await freeCode(agency._id, member.userId);
  await endCodePlan(member.userId, 'Has a Pro plan of their own');
  const user = await User.findById(member.userId);
  if (user) { await syncAccountPlan(user); await user.save(); }
};

/** An unused code nobody has a seat for any more would bring in somebody without one. */
const stopCodesWithoutSeat = async (agencyId: unknown, seats: number): Promise<void> => {
  const agency = await Agency.findById(agencyId);
  if (!agency) return;
  const stopped = await Promise.all(codesWithoutSeat(agency, seats).map((code) => stopCode(agencyId, code)));
  const count = stopped.filter(Boolean).length;
  if (count > 0) await tell(agency.ownerId, messages.codesStopped(agency, count));
};

const giveSeat = async (agency: IAgency, member: Member, seats: number, now: Date): Promise<boolean> => {
  await ensureRecord(agency._id, member.userId);
  if (!(await takeSeat(agency._id, member.userId, seats, now))) return false;
  const [name, { free, pro }] = await Promise.all([nameOf(member.userId), planNumbers()]);
  await Promise.all([tell(member.userId, messages.seatTaken(agency, { free: free.listings, pro: pro.privateListings })), tell(agency.ownerId, messages.ownerSeatTaken(agency, name))]);
  tellAccount(member.userId, { type: 'plan-changed' });
  return true;
};

const waitOrLeave = async (agency: IAgency, member: Member, now: Date): Promise<void> => {
  if (member.leaveBy && member.leaveBy > now) return;
  const name = await nameOf(member.userId);
  if (member.leaveBy) {
    if (!(await endMembership(agency, member.userId, 'removed'))) return;
    await Promise.all([tell(member.userId, messages.removedWithoutPlan(agency)), tell(agency.ownerId, messages.ownerRemovedWithoutPlan(agency, name))]);
    return;
  }
  const leaveBy = new Date(now.getTime() + LEAVE_NOTICE_DAYS * 86_400_000);
  if (!(await setLeaveBy(agency._id, member.userId, leaveBy))) return;
  await Promise.all([tell(member.userId, messages.noSeat(agency, leaveBy)), tell(agency.ownerId, messages.ownerNoSeat(agency, name, leaveBy))]);
  tellAccount(member.userId, { type: 'plan-changed' });
};

/**
 * Brings the seats of an agency in line with the plans of its people: who pays
 * for Pro frees theirs, who has no plan takes a free one, and who finds none
 * has some days to get a plan. Safe to call at any time and more than once.
 */
export const settleSeats = async (agencyId: unknown, now = new Date()): Promise<void> => {
  const agency = await Agency.findById(agencyId);
  if (!agency || !agencyPlanRuns(agency, now)) return;
  const members = await membersOf(agency, now);
  for (const member of members.filter(({ standing }) => standing === 'pro')) await freeSeatOfPro(agency, member);
  for (const member of members.filter(({ standing, leaveBy }) => standing === 'code' && leaveBy)) await clearSeat(agency._id, member.userId);

  const waiting = members.filter(({ standing }) => standing === 'waiting').sort(byWaiting);
  if (waiting.length === 0) return;
  const seats = await seatsOfPlan();
  for (const member of waiting) {
    if (!(await giveSeat(agency, member, seats, now))) await waitOrLeave(agency, member, now);
  }
  await stopCodesWithoutSeat(agencyId, seats);
};
