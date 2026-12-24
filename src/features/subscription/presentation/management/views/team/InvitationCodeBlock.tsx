import React from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircleIcon } from '@/src/shared/icons';
import CopyIcon from '../CopyIcon';
import type { SubscriptionManagementModel } from '../../hooks/useSubscriptionManagement';

/** The agency's invitation code, to copy and share. */
const InvitationCodeBlock: React.FC<{ m: SubscriptionManagementModel }> = ({ m }) => {
  const { t } = useTranslation('subscription');
  const { agencyTeamData, copiedCode, handleCopyCode } = m;
  return (
    <div className="mt-4 pt-4 border-t border-neutral-100">
      <p className="text-sm font-medium text-neutral-700 mb-2">{t('management.invitationCode', 'Agency Invitation Code')}</p>
      <div className="flex items-center gap-2">
        <div className="flex-1 flex items-center justify-between bg-neutral-50 border border-neutral-200 rounded-lg px-3 py-2">
          <code className="text-sm font-mono text-neutral-800">{agencyTeamData.invitationCode}</code>
          <button
            onClick={() => handleCopyCode(agencyTeamData.invitationCode)}
            className="p-1.5 text-neutral-500 hover:text-primary hover:bg-neutral-100 rounded-md transition-colors"
            title={t('management.copyCode', 'Copy code')}
          >
            {copiedCode === agencyTeamData.invitationCode ? (
              <CheckCircleIcon className="w-4 h-4 text-green-500" />
            ) : (
              <CopyIcon className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
      <p className="text-xs text-neutral-500 mt-1">
        {t('management.shareCodeHint', 'Share this code with agents to let them join your agency')}
      </p>
    </div>
  );
};

export default InvitationCodeBlock;
