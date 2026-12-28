import React from 'react';
import { useTranslation } from 'react-i18next';
import type { BulkPropertyActionPayload } from '../../types';

const BUTTON = 'min-h-[44px] rounded-lg px-4 text-sm font-medium text-white transition-colors disabled:opacity-50';

/** What can be done with the chosen listings at once. */
const BulkActions: React.FC<{ count: number; isBusy: boolean; onAction: (action: BulkPropertyActionPayload['action']) => void }> = ({ count, isBusy, onAction }) => {
  const { t } = useTranslation(['agencyDashboard']);
  return (
    <div className="flex flex-wrap items-center gap-2" aria-busy={isBusy}>
      <span className="text-sm text-gray-600">{t('agencyDashboard:properties.selected', '{{count}} selected', { count })}</span>
      <button type="button" onClick={() => onAction('activate')} disabled={isBusy} className={`${BUTTON} bg-indigo-600 hover:bg-indigo-700`}>
        {t('agencyDashboard:properties.putOnline', 'Put online')}
      </button>
      <button type="button" onClick={() => onAction('deactivate')} disabled={isBusy} className={`${BUTTON} bg-red-600 hover:bg-red-700`}>
        {t('agencyDashboard:properties.deactivate', 'Deactivate')}
      </button>
    </div>
  );
};

export default BulkActions;
