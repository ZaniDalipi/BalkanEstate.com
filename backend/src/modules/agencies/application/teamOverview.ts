import type { IAgency } from '../../../models/Agency';
import User from '../../../models/User';
import { keepRealMembers, memberRecord } from '../../agencyAccess';
import { agencyListingTotals, agencyPlanRuns, codePlan, heldPlans, ownPro, type AgencyListingTotals } from '../../billing';
import { daysLeft, standingOf, type Standing } from '../domain/memberStanding';
import { codeOf, codesToMake, seatsTaken, unusedCodes } from '../domain/seats';
import { seatsOfPlan } from '../infrastructure/seats';

export interface TeamMember {
  userId: string;
  name: string;
  standing: Standing;
  productId: string | null;
  planEndsAt: Date | null;
  /** While waiting without a seat: until when. */
  leaveBy: Date | null;
  daysLeft: number | null;
  /** What their own plan adds to the total now: a year they already used 100 of adds the rest. */
  adds: number;
  posted: number;
}

export interface TeamOverview {
  runs: boolean;
  planEndsAt: Date | null;
  seats: { total: number; taken: number; unusedCodes: number; codesToMake: number };
  listings: AgencyListingTotals;
  members: TeamMember[];
}

/** Every agent's plan and seat, and the listings the agency shares. For the people who run it. */
export const teamOverview = async (agency: IAgency, now = new Date()): Promise<TeamOverview> => {
  await keepRealMembers(agency);
  const ids = [...new Set([agency.ownerId, ...agency.agents].map(String))];
  const [people, listings, total] = await Promise.all([
    User.find({ _id: { $in: ids } }).select('name').lean(), agencyListingTotals(agency), seatsOfPlan(),
  ]);
  const runs = agencyPlanRuns(agency, now);
  const names = new Map(people.map(({ _id, name }) => [String(_id), name]));
  const posted = new Map(listings.posted.map(({ userId, count }) => [userId, count]));
  const brought = new Map(listings.parts.flatMap(({ broughtBy, limit }) => (broughtBy ? [[broughtBy, limit] as const] : [])));
  const members = await Promise.all(ids.map(async (userId): Promise<TeamMember> => {
    const { seat, leaveBy } = memberRecord(agency.agentDetails, userId) ?? {};
    const isOwner = String(agency.ownerId) === userId;
    const plans = await heldPlans(userId, runs, now);
    const found = standingOf({ isOwner, plans, seat });
    // While the agency's plan is over, an agent with a code only waits for it to be renewed
    const standing = !runs && found === 'waiting' && codeOf(agency, userId) ? 'code' : found;
    const plan = isOwner ? undefined : ownPro(plans) ?? codePlan(plans);
    return {
      userId, name: names.get(userId) ?? '', standing, productId: plan?.productId ?? null,
      planEndsAt: isOwner ? agency.subscription?.expiresAt ?? null : plan?.expirationDate ?? null,
      leaveBy: standing === 'waiting' ? leaveBy ?? null : null, daysLeft: standing === 'waiting' ? daysLeft(leaveBy, now) : null,
      adds: brought.get(userId) ?? 0, posted: posted.get(userId) ?? 0,
    };
  }));
  return {
    runs, planEndsAt: agency.subscription?.expiresAt ?? null, listings, members,
    seats: { total, taken: seatsTaken(agency), unusedCodes: unusedCodes(agency, now).length, codesToMake: codesToMake(agency, total, now) },
  };
};
