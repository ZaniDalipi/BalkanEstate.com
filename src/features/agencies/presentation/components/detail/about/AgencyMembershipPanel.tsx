import React from 'react';
import { useNotification } from '@/src/shared/hooks/useNotification';
import type { AgencyPermissions } from '../../../../domain/agencyPermissions';
import type { AgencyDetail, PromotionCoupons } from '../../../../domain/agencyTypes';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';
import AgencyActionButtons from './AgencyActionButtons';
import AgencyAgentCodesCard from './AgencyAgentCodesCard';
import AgencyCouponsCard from './AgencyCouponsCard';
import AgencyInvitationCodeCard from './AgencyInvitationCodeCard';

interface AgencyMembershipPanelProps {
  agency: AgencyDetail;
  promotionCoupons?: PromotionCoupons;
  perms: AgencyPermissions;
  pendingJoinRequests: number;
  onEdit: () => void;
  onOpenJoinRequests: () => void;
  onRequestToJoin: () => void;
  onGenerateInvitationCode: () => void;
}

/** For the agency's own people: coupons, registration and invitation codes, and the actions. */
const AgencyMembershipPanel: React.FC<AgencyMembershipPanelProps> = ({ agency, promotionCoupons, perms, ...actions }) => {
  const t = useAgencyT();
  const { success } = useNotification();
  const copyCode = async (code: string) => {
    navigator.clipboard.writeText(code);
    await success(t('messages.copiedTitle', 'Copied!'), t('messages.invitationCodeCopied', 'Invitation code copied to clipboard!'));
  };
  const agentCodes = agency.agentCoupons;

  return (
    <>
      {perms.canSeeCoupons && promotionCoupons && <AgencyCouponsCard coupons={promotionCoupons} />}
      {perms.canSeeAdminInfo && (
        <div className="mt-6 space-y-4">
          {agentCodes?.coupons && agentCodes.coupons.length > 0 && <AgencyAgentCodesCard codes={agentCodes} onCopy={copyCode} />}
        </div>
      )}
      <div className="mt-8 pt-6 border-t border-slate-100">
        {perms.canSeeAdminInfo && (
          <AgencyInvitationCodeCard code={agency.invitationCode} onCopy={copyCode} onGenerate={actions.onGenerateInvitationCode} />
        )}
        <AgencyActionButtons
          perms={perms}
          pendingJoinRequests={actions.pendingJoinRequests}
          onEdit={actions.onEdit}
          onOpenJoinRequests={actions.onOpenJoinRequests}
          onRequestToJoin={actions.onRequestToJoin}
        />
      </div>
    </>
  );
};

export default AgencyMembershipPanel;
