import React from 'react';
import { useTranslation } from 'react-i18next';
import { TicketIcon } from '@/src/shared/icons';
import type { JoinMethod } from '../../hooks/management/useAgencyManagement';

const tab = (active: boolean, activeColor: string) =>
  `flex-1 px-4 py-2 text-sm font-medium rounded-md transition-all ${active ? `bg-white ${activeColor} shadow-sm` : 'text-gray-600 hover:text-gray-900'}`;

/** Join with an invitation code (a request) or an agency coupon (at once). */
const JoinMethodToggle: React.FC<{ value: JoinMethod; onChange: (m: JoinMethod) => void }> = ({ value, onChange }) => {
  const { t } = useTranslation(['agencies', 'common']);
  return (
    <div className="mb-4 flex gap-2 p-1 bg-gray-100 rounded-lg">
      <button type="button" onClick={() => onChange('invitation')} className={tab(value === 'invitation', 'text-blue-700')}>
        {t('agencies:management.invitationCode', 'Invitation Code')}
      </button>
      <button type="button" onClick={() => onChange('coupon')} className={`${tab(value === 'coupon', 'text-amber-700')} flex items-center justify-center gap-2`}>
        <TicketIcon className="w-4 h-4" />
        {t('agencies:management.agentCoupon', 'Agent Coupon')}
      </button>
    </div>
  );
};

export default JoinMethodToggle;
