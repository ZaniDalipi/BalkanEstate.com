import type { AgencyDetail, AgencyMember, AgentCoupon, AgentCoupons } from './agencyTypes';

const memberId = (m: AgencyMember) => String(m.id || m._id);

/** The member list without the removed agent. */
export const withoutMember = (members: readonly AgencyMember[], removedId: string): AgencyMember[] =>
  members.filter(m => memberId(m) !== String(removedId));

/** Who used the code: populated, or (older records) just their id. */
const usedById = (coupon: AgentCoupon): string | undefined => {
  const by: unknown = coupon.usedBy;
  if (!by) return undefined;
  return typeof by === 'string' ? by : String((by as { _id?: string })._id || by);
};

/** The removed agent's registration code becomes available again. */
export const freeAgentCoupon = (coupons: AgentCoupons | undefined, removedId: string): AgentCoupons | undefined => {
  if (!coupons) return coupons;
  return {
    ...coupons,
    available: (coupons.available || 0) + 1,
    used: Math.max(0, (coupons.used || 0) - 1),
    coupons: coupons.coupons?.map(c =>
      usedById(c) === String(removedId) && c.status === 'used'
        ? { ...c, status: 'available' as const, usedBy: null, usedAt: undefined }
        : c,
    ) || [],
  };
};

/**
 * The agency right after a member left or was removed, before the server's copy
 * arrives: one agent fewer (or the count the server pushed) and their code freed.
 */
export const agencyAfterMemberRemoved = (
  agency: AgencyDetail,
  removedId: string,
  totalAgents?: number,
): AgencyDetail => ({
  ...agency,
  totalAgents: totalAgents ?? Math.max(0, (agency.totalAgents || 0) - 1),
  agentCoupons: freeAgentCoupon(agency.agentCoupons, removedId),
});

/** The agency's admin list after granting or taking away a member's admin rights. */
export const withAdmin = (admins: readonly string[] | undefined, userId: string, makeAdmin: boolean): string[] =>
  makeAdmin ? [...(admins || []), userId] : (admins?.filter(id => id !== userId) || []);

/** Whether the member is one of the agency's admins. */
export const isMemberAdmin = (admins: readonly string[] | undefined, id: string): boolean =>
  !!id && !!admins?.some(adminId => String(adminId) === String(id));
