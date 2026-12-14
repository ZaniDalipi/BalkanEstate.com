import React from 'react';
import TeamCodesHeader from './TeamCodesHeader';
import InvitationCodeBlock from './InvitationCodeBlock';
import AgentCouponsBlock from './AgentCouponsBlock';
import PromotionCouponsBlock from './PromotionCouponsBlock';
import AgentBenefitsNote from './AgentBenefitsNote';
import type { SubscriptionManagementModel } from '../../hooks/useSubscriptionManagement';

/** The agency owner's team: codes used, invitation code, agent and promotion coupons. */
const AgencyTeamSection: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { agencyTeamData } = m;
  return (
    <div className="bg-white rounded-xl border border-neutral-200 p-4 shadow-sm">
      {/* Header with coupon usage count */}
      <TeamCodesHeader m={m} />

      {/* Invitation Code */}
      {agencyTeamData.invitationCode && <InvitationCodeBlock m={m} />}

      {/* Agent Coupons Section */}
      {agencyTeamData.agentCoupons && <AgentCouponsBlock m={m} />}

      {/* Promotion Coupons Section */}
      {agencyTeamData.promotionCoupons && <PromotionCouponsBlock m={m} />}

      {/* Info about agent benefits */}
      <AgentBenefitsNote m={m} />
    </div>
  );
};

export default AgencyTeamSection;
