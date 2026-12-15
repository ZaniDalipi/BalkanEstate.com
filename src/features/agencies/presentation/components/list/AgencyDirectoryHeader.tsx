import React from 'react';
import { useTranslation } from 'react-i18next';
import type { AgencyDetail as Agency } from '../../../domain/agencyTypes';
import { SoftIcon } from '@/src/shared/illustrations';
import { directoryLeaders, type DirectoryFilter } from '../../../domain/agencyDirectory';

/** The list's title and count, and the best figures among the agencies shown. */
const AgencyDirectoryHeader: React.FC<{ agencies: readonly Agency[]; filter: DirectoryFilter; searchQuery: string }> = ({ agencies, filter, searchQuery }) => {
  const { t } = useTranslation(['agents']);
  const agencyStats = directoryLeaders(agencies);
  return (
    <div className="mb-5 sm:mb-8">
      <div className="flex items-center gap-3 mb-1.5 sm:mb-2">
        <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-neutral-900">
          {filter === 'myAgency' ? t('agencies.yourAgency') :
           filter === 'featured' ? t('agencies.featuredAgencies') :
           t('agencies.topRealEstateAgencies')}
        </h2>
        <span className="text-xs sm:text-sm text-white bg-primary px-2.5 py-1 rounded-full font-semibold">
          {agencies.length}
        </span>
      </div>
      <p className="text-neutral-500 text-xs sm:text-sm">
        {searchQuery
          ? t('agencies.showingMatching', { count: agencies.length, query: searchQuery })
          : t('agencies.browseAgencies')}
      </p>

      {/* Stats Row - Compact horizontal */}
      {agencies.length > 0 && (
        <div className="flex items-center gap-4 sm:gap-6 mt-4 sm:mt-6 py-3 sm:py-4 px-4 sm:px-6 bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm">
          <div className="flex items-center gap-2 sm:gap-3">
            <SoftIcon name="home" className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0" />
            <div>
              <div className="text-lg sm:text-xl font-bold text-gray-900 leading-none">
                {agencyStats.mostProperties}
              </div>
              <div className="text-[10px] sm:text-xs text-gray-500">{t('agencies.mostProperties')}</div>
            </div>
          </div>

          <div className="w-px h-8 bg-gray-200" />

          <div className="flex items-center gap-2 sm:gap-3">
            <SoftIcon name="users" className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0" />
            <div>
              <div className="text-lg sm:text-xl font-bold text-gray-900 leading-none">
                {agencyStats.mostAgents}
              </div>
              <div className="text-[10px] sm:text-xs text-gray-500">{t('agencies.mostAgents')}</div>
            </div>
          </div>

          <div className="w-px h-8 bg-gray-200" />

          <div className="flex items-center gap-2 sm:gap-3">
            <SoftIcon name="calendar" className="w-9 h-9 sm:w-10 sm:h-10 flex-shrink-0" />
            <div>
              <div className="text-lg sm:text-xl font-bold text-gray-900 leading-none">
                {agencyStats.mostExperience}+
              </div>
              <div className="text-[10px] sm:text-xs text-gray-500">{t('agencies.mostExperience')}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgencyDirectoryHeader;
