import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agency } from '@/src/shared/types';
import AgencyCard from './AgencyCard';

/** The top three on their own, the rest below; fewer than three stand side by side. */
const AgencyGrid: React.FC<{ agencies: Agency[]; total: number }> = ({ agencies, total }) => {
  const { t } = useTranslation('agents');

  if (agencies.length < 3) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        {agencies.map((agency, index) => <AgencyCard key={agency._id} agency={agency} index={index} />)}
      </div>
    );
  }
  return (
    <>
      {/* Featured Top 3 Agencies - Showcase Section */}
      <div className="mb-6 sm:mb-10">
        <div className="flex items-center gap-2 mb-4 sm:mb-6">
          <h3 className="text-base sm:text-lg font-bold text-gray-900">{t('agencies.topAgencies')}</h3>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {agencies.slice(0, 3).map((agency, index) => (
            <div
              key={agency._id}
              className={index === 0 ? 'lg:col-span-1' : ''}
            >
              <AgencyCard agency={agency} index={index} />
            </div>
          ))}
        </div>
      </div>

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
                  {t('agencies.moreAgencies')} ({total - 3})
                </span>
              </div>
            </div>
          </div>

          {/* Responsive grid: 1 col mobile, 2 col tablet, 3 col desktop */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
            {agencies.slice(3).map((agency, index) => (
              <div key={agency._id}>
                <AgencyCard agency={agency} index={index + 3} isCompact />
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
};

export default AgencyGrid;
