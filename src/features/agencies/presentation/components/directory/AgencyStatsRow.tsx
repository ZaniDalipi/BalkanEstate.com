import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { AgencySummary } from '../../../data/agencyDirectoryApi';

/** The records among the agencies found. */
const AgencyStatsRow: React.FC<{ summary: AgencySummary }> = ({ summary }) => {
  const { t } = useTranslation('agents');

  return (
    <div className="flex items-center gap-4 sm:gap-6 mt-4 sm:mt-6 py-3 sm:py-4 px-4 sm:px-6 bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm">
      <div className="flex items-center gap-2 sm:gap-3">
        <SoftIcon name="home" className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0" />
        <div>
          <div className="text-lg sm:text-xl font-bold text-gray-900 leading-none">
            {summary.mostProperties}
          </div>
          <div className="text-[10px] sm:text-xs text-gray-500">{t('agencies.mostProperties')}</div>
        </div>
      </div>

      <div className="w-px h-8 bg-gray-200" />

      <div className="flex items-center gap-2 sm:gap-3">
        <SoftIcon name="users" className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0" />
        <div>
          <div className="text-lg sm:text-xl font-bold text-gray-900 leading-none">
            {summary.mostAgents}
          </div>
          <div className="text-[10px] sm:text-xs text-gray-500">{t('agencies.mostAgents')}</div>
        </div>
      </div>

      <div className="w-px h-8 bg-gray-200" />

      <div className="flex items-center gap-2 sm:gap-3">
        <SoftIcon name="calendar" className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0" />
        <div>
          <div className="text-lg sm:text-xl font-bold text-gray-900 leading-none">
            {summary.mostExperience}+
          </div>
          <div className="text-[10px] sm:text-xs text-gray-500">{t('agencies.mostExperience')}</div>
        </div>
      </div>
    </div>
  );
};

export default AgencyStatsRow;
