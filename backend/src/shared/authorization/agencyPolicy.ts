import { allow, deny, type Decision } from './decision';
import { isOneOf, sameId } from './ownership';

/**
 * What somebody may do in an agency.
 *
 *  - owner: everything, including people and coupons.
 *  - admin (an agent the owner chose): runs the dashboard and edits the profile.
 *  - member: works with their own listings and leads, sees the team.
 */
export interface AgencyPeople { ownerId: unknown; admins?: readonly unknown[] | null; agents?: readonly unknown[] | null }
export type AgencyRole = 'owner' | 'admin' | 'member';

export const agencyRoleOf = (agency: AgencyPeople, userId: unknown): AgencyRole | null => {
  if (sameId(agency.ownerId, userId)) return 'owner';
  const isMember = isOneOf(userId, agency.agents);
  // Somebody who left the agency is no admin any more, even if the list still has them.
  if (isMember && isOneOf(userId, agency.admins)) return 'admin';
  return isMember ? 'member' : null;
};

export const isManager = (role: AgencyRole | null | undefined): boolean => role === 'owner' || role === 'admin';

/** People who can be taken out of the agency: its members, except the owner. */
export const canRemoveMember = (agency: AgencyPeople, userId: unknown): Decision => {
  if (sameId(agency.ownerId, userId)) return deny('The owner cannot be removed from the agency');
  return isOneOf(userId, agency.agents) ? allow : deny('This agent is not part of your agency');
};

/** Whose listings and leads somebody may work with: managers everybody's, members their own. */
export const workScope = (agency: AgencyPeople, userId: unknown): string[] => {
  const role = agencyRoleOf(agency, userId);
  if (isManager(role)) return (agency.agents ?? []).map(String);
  return role === 'member' ? [String(userId)] : [];
};
