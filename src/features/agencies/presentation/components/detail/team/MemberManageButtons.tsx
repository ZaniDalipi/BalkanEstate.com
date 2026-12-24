import React from 'react';
import { ShieldCheckIcon, XMarkIcon } from '@/src/shared/icons';
import { useAgencyT } from '../../../hooks/detail/useAgencyT';

const SMALL = 'inline-flex items-center gap-1 px-2.5 py-1 text-[10px] font-semibold rounded-md transition-colors';
const DANGER = `${SMALL} text-red-600 bg-red-50 hover:bg-red-100 disabled:opacity-50 disabled:cursor-wait`;
const Spinner = () => <div className="animate-spin rounded-full h-2.5 w-2.5 border-b border-red-600"></div>;

/** Clicks on these buttons don't open the member's profile. */
const own = (action: () => void) => (e: React.MouseEvent) => {
  e.stopPropagation();
  action();
};

interface ManageProps {
  isMemberAdmin: boolean;
  removing: boolean;
  onToggleAdmin: () => void;
  onRemove: () => void;
}

/** The owner's buttons on another member's card: admin rights and removal. */
export const MemberManageButtons: React.FC<ManageProps> = ({ isMemberAdmin, removing, onToggleAdmin, onRemove }) => {
  const t = useAgencyT();
  return (
    <div className="flex gap-1.5 ml-auto">
      <button
        onClick={own(onToggleAdmin)}
        className={`${SMALL} ${isMemberAdmin ? 'text-slate-500 bg-slate-100 hover:bg-slate-200' : 'text-sky-600 bg-sky-50 hover:bg-sky-100'}`}
        title={isMemberAdmin ? t('agencies:ui.agencyDetailPage.removeAdminRights', 'Remove admin rights') : t('agencies:ui.agencyDetailPage.makeAdmin', 'Make admin')}
      >
        <ShieldCheckIcon className="w-3 h-3" />
        {isMemberAdmin ? t('agencyDetails:teamMembers.removeAdmin') : t('agencyDetails:teamMembers.makeAdmin')}
      </button>
      <button onClick={own(onRemove)} disabled={removing} className={DANGER} title={t('agencies:ui.agencyDetailPage.removeAgentFromAgency', 'Remove agent from agency')}>
        {removing
          ? <><Spinner />{t('agencyDetails:teamMembers.removing')}</>
          : <><XMarkIcon className="w-3 h-3" />{t('agencyDetails:teamMembers.remove')}</>}
      </button>
    </div>
  );
};

/** The viewer's own card: leave the agency. */
export const MemberLeaveButton: React.FC<{ leaving: boolean; onLeave: () => void }> = ({ leaving, onLeave }) => {
  const t = useAgencyT();
  return (
    <div className="flex gap-1.5 ml-auto">
      <button onClick={own(onLeave)} disabled={leaving} className={DANGER} title={t('agencies:ui.agencyDetailPage.leaveThisAgency', 'Leave this agency')}>
        {leaving
          ? <><Spinner />{t('agencyDetails:teamMembers.leaving')}</>
          : <><XMarkIcon className="w-3 h-3" />{t('agencyDetails:teamMembers.leaveAgency')}</>}
      </button>
    </div>
  );
};
