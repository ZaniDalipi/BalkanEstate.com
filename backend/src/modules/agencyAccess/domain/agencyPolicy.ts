import { allow, deny, isOneOf, sameId, type Decision } from '../../../shared/authorization';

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

/** Who can be taken out: the owner takes out anybody but themselves, an admin takes out members. */
export const canRemoveMember = (agency: AgencyPeople, byUserId: unknown, userId: unknown): Decision => {
  const by = agencyRoleOf(agency, byUserId);
  if (!isManager(by)) return deny('Only the agency owner and agency admins can remove agents');
  const role = agencyRoleOf(agency, userId);
  if (!role) return deny('This agent is not part of your agency');
  if (role === 'owner') return deny('The owner cannot be removed from the agency');
  return role === 'member' || by === 'owner' ? allow : deny('Only the owner can remove an agency admin');
};

/** Whose listings and leads somebody may work with: managers everybody's, members their own. */
export const workScope = (agency: AgencyPeople, userId: unknown): string[] => {
  const role = agencyRoleOf(agency, userId);
  if (isManager(role)) return (agency.agents ?? []).map(String);
  return role === 'member' ? [String(userId)] : [];
};
