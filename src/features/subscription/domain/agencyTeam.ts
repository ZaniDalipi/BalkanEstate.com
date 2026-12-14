import type { AgencyTeamData, AgentCoupons, PromotionCouponData } from './subscriptionTypes';

export interface AgencyAnswer {
  _id: string | number;
  invitationCode?: string;
  totalAgents?: number;
  agents?: unknown[];
}

export interface AgencyCouponsAnswer {
  agentCoupons?: AgentCoupons | null;
  promotionCoupons?: PromotionCouponData | null;
}

/** The team section's data from the agency and its coupons (null coupons when that request failed). */
export function toAgencyTeamData(agency: AgencyAnswer, coupons: AgencyCouponsAnswer | null, maxAgents: number): AgencyTeamData {
  return {
    agencyId: String(agency._id),
    invitationCode: agency.invitationCode || '',
    totalAgents: agency.totalAgents || agency.agents?.length || 0,
    maxAgents,
    agentCoupons: coupons ? coupons.agentCoupons ?? null : null,
    promotionCoupons: coupons?.promotionCoupons || null,
  };
}

/** Agent invitation codes: 5 assumed when unknown. */
export function teamCodeCounts(team: AgencyTeamData): { total: number; used: number; remaining: number; percent: number } {
  const total = team.agentCoupons?.coupons?.length ?? 5;
  const used = team.agentCoupons?.used ?? 0;
  return { total, used, remaining: total - used, percent: total > 0 ? Math.min(100, (used / total) * 100) : 0 };
}
