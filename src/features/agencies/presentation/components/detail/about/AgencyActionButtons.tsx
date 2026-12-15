import React from 'react';
import { ChevronRightIcon, PencilIcon } from '@/constants';
import { SoftIcon } from '@/src/shared/illustrations';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import type { AgencyPermissions } from '../../../../domain/agencyPermissions';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

interface AgencyActionButtonsProps {
  perms: Pick<AgencyPermissions, 'isAdmin' | 'isUserInThisAgency' | 'canRequestToJoin' | 'hasProSubscription'>;
  pendingJoinRequests: number;
  onEdit: () => void;
  onOpenJoinRequests: () => void;
  onRequestToJoin: () => void;
}

const DASHBOARD = 'inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-sm font-semibold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-300 shadow-lg shadow-blue-600/25';

/** What the viewer can do with the agency: manage it, open its dashboard, or ask to join. */
const AgencyActionButtons: React.FC<AgencyActionButtonsProps> = ({ perms, pendingJoinRequests, onEdit, onOpenJoinRequests, onRequestToJoin }) => {
  const t = useAgencyT();
  const dashboard = (
    <button onClick={() => navigate(paths.agencyDashboard())} className={DASHBOARD}>
      <SoftIcon name="chart" className="w-5 h-5 flex-shrink-0" />
      {t('actions.goToDashboard', 'Go to Dashboard')}
    </button>
  );

  return (
    <div className="flex flex-wrap gap-3">
      {perms.isAdmin && (
        <>
          {dashboard}
          <button onClick={onEdit} className="inline-flex items-center gap-2 px-5 py-2.5 bg-slate-900 text-white text-sm font-semibold rounded-xl hover:bg-slate-800 transition-all duration-300 shadow-lg shadow-slate-900/25">
            <PencilIcon className="w-4 h-4" />
            {t('actions.editAgency', 'Edit Agency')}
          </button>
          <button onClick={onOpenJoinRequests} className="relative inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 transition-all duration-300 shadow-lg shadow-primary/25">
            <SoftIcon name="bell" className="w-5 h-5 flex-shrink-0" />
            {t('actions.manageJoinRequests', 'Manage Join Requests')}
            {pendingJoinRequests > 0 && (
              <span className="absolute -top-2 -right-2 inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-red-500 rounded-full animate-pulse">
                {pendingJoinRequests}
              </span>
            )}
          </button>
        </>
      )}
      {!perms.isAdmin && perms.isUserInThisAgency && dashboard}
      {perms.canRequestToJoin && (
        <button onClick={onRequestToJoin} className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700 transition-all duration-300 shadow-lg shadow-emerald-600/25">
          <SoftIcon name="users" className="w-5 h-5 flex-shrink-0" />
          {t('actions.requestToJoin', 'Request to Join Agency')}
        </button>
      )}
      {perms.canRequestToJoin && !perms.hasProSubscription && (
        <div className="inline-flex flex-wrap items-center gap-2 px-4 py-2 bg-amber-50 text-amber-700 text-xs font-medium rounded-lg border border-amber-200">
          <SoftIcon name="sparkles" className="w-4 h-4 flex-shrink-0" />
          <span>{t('actions.proRequiredForInviteCode', 'Pro subscription required for invitation codes. Use a coupon code to join.')}</span>
          <button type="button" onClick={() => navigate(paths.pricing())} className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-800 font-semibold transition-colors">
            {t('actions.viewPlans', 'View Plans')}
            <ChevronRightIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};

export default AgencyActionButtons;
