import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AgencyDetail as Agency } from '../../../domain/agencyTypes';
import { SoftIcon } from '@/src/shared/illustrations';
import AgencyScoringPanel from '../AgencyScoringPanel';
import AgencyRankCard from './AgencyRankCard';

/** The scoring explainer, the top three showcased, then the rest. */
const AgencyDirectoryGrid: React.FC<{ agencies: readonly Agency[] }> = ({ agencies }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Scoring explanation panel */}
      <AgencyScoringPanel defaultCollapsed={false} />

      {/* Featured Top 3 Agencies - Showcase Section */}
      {agencies.length >= 3 && (
        <div className="mb-6 sm:mb-10">
          <div className="flex items-center gap-2 mb-4 sm:mb-6">
            <SoftIcon name="trophy" className="w-7 h-7 sm:w-8 sm:h-8" />
            <h3 className="text-base sm:text-lg font-bold text-gray-900">{t('agencies.topAgencies')}</h3>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {agencies.slice(0, 3).map((agency, index) => (
              <div
                key={agency._id}
                className={index === 0 ? 'lg:col-span-1' : ''}
              >
                <AgencyRankCard agency={agency} index={index} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* All Other Agencies */}
      {agencies.length > 3 && (
        <>
          <div className="my-6 sm:my-8">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center">
                <span className="px-4 sm:px-6 py-1.5 sm:py-2 bg-white text-gray-600 text-xs sm:text-sm font-semibold rounded-full border border-gray-200 shadow-sm">
                  {t('agencies.moreAgencies')} ({agencies.length - 3})
                </span>
              </div>
            </div>
          </div>

          {/* Responsive grid: 1 col mobile, 2 col tablet, 3 col desktop */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
            {agencies.slice(3).map((agency, index) => (
              <div key={agency._id}>
                <AgencyRankCard agency={agency} index={index + 3} isCompact />
              </div>
            ))}
          </div>
        </>
      )}

      {/* If less than 3 agencies, show them in a grid */}
      {agencies.length > 0 && agencies.length < 3 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          {agencies.map((agency, index) => (
            <div key={agency._id}>
              <AgencyRankCard agency={agency} index={index} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AgencyDirectoryGrid;
