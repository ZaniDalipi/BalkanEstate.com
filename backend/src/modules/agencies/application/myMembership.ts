import type { IUser } from '../../../models/User';
import type { HydratedDocument } from 'mongoose';
import { memberRecord } from '../../agencyAccess';
import { agencyPlanRuns, heldPlans, listingAllowanceOf, type ListingAllowance } from '../../billing';
import { memberAgencyOf } from '../../identity/infrastructure/memberAgency';
import { hidingNotice, type HidingNotice } from '../../properties/application/hideExtraListings';
import { daysLeft, standingOf, type Standing } from '../domain/memberStanding';

export interface MyMembership { agencyId: string; name: string; standing: Standing; runs: boolean; leaveBy: Date | null; daysLeft: number | null }
export interface MyPlan { listings: ListingAllowance; membership: MyMembership | null; hiding: HidingNotice | null }

const membershipOf = async (user: Pick<IUser, '_id'>, now: Date): Promise<MyMembership | null> => {
  const agency = await memberAgencyOf(user._id);
  if (!agency) return null;
  const { seat, leaveBy } = memberRecord(agency.agentDetails, user._id) ?? {};
  const runs = agencyPlanRuns(agency, now);
  const standing = standingOf({ isOwner: String(agency.ownerId) === String(user._id), plans: await heldPlans(user._id, runs, now), seat });
  const waits = standing === 'waiting' && runs;
  return { agencyId: String(agency._id), name: agency.name, standing, runs, leaveBy: waits ? leaveBy ?? null : null, daysLeft: waits ? daysLeft(leaveBy, now) : null };
};

/** What somebody has now: listings left on each side, their place in the agency, and what will be hidden. */
export const myPlan = async (user: HydratedDocument<IUser> | IUser, now = new Date()): Promise<MyPlan> => {
  const [listings, membership, hiding] = await Promise.all([
    listingAllowanceOf(user), membershipOf(user, now), hidingNotice(user as HydratedDocument<IUser>, now),
  ]);
  return { listings, membership, hiding };
};
