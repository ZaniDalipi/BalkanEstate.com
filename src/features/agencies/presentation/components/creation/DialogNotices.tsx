import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencyCreationDialog } from '../../hooks/creation/useAgencyCreationDialog';

/** Why the user cannot create an agency yet (and the way there), or that Enterprise needs no payment. */
const DialogNotices: React.FC<{ dialog: AgencyCreationDialog; onClose: () => void }> = ({ dialog, onClose }) => {
  const { t } = useTranslation(['agents']);
  const { agencyEligibility, isUserAgent, canSkipPayment } = dialog;

  return (
    <>
      {!agencyEligibility.allowed && (
        <div className="mx-5 mb-3 p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex-shrink-0">
          <div className="flex items-start gap-2.5">
            <SoftIcon name="warning" className="w-6 h-6 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-amber-800">
                {agencyEligibility.reason?.includes('agent') ? t('agents:agencyCreation.eligibility.agentRequired', 'Agent Status Required') : t('agents:agencyCreation.eligibility.proRequired', 'Pro Subscription Required')}
              </p>
              <p className="text-xs text-amber-700 mt-0.5">{agencyEligibility.reason}</p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate(isUserAgent ? paths.pricing() : paths.account('profile'));
                }}
                className="mt-2 px-3 py-1.5 bg-amber-500 text-white text-xs font-semibold rounded-lg hover:bg-amber-600 transition-colors"
              >
                {!isUserAgent ? t('agents:agencyCreation.eligibility.becomeAgent', 'Become an Agent First') : t('agents:agencyCreation.eligibility.upgradeToPro', 'Upgrade to Pro')}
              </button>
            </div>
          </div>
        </div>
      )}

      {canSkipPayment && (
        <div className="mx-5 mb-3 flex-shrink-0">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-green-100 text-green-700 rounded-full text-xs font-semibold">
            <SoftIcon name="check" className="w-4 h-4 flex-shrink-0" />
            {t('agents:agencyCreation.enterprise.active', 'Enterprise Active — No Payment Required')}
          </div>
        </div>
      )}
    </>
  );
};

export default DialogNotices;
