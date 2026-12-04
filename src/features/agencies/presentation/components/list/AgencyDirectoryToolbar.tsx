import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import { isDirectorySort, type DirectoryFilter, type DirectorySort } from '../../../domain/agencyDirectory';

interface Props {
  filter: DirectoryFilter;
  onFilter: (filter: DirectoryFilter) => void;
  sortBy: DirectorySort;
  onSort: (sort: DirectorySort) => void;
  /** The agent belongs to an agency: offer "my agency". */
  showMyAgency: boolean;
}

/** All / featured / my agency, and the order. */
const AgencyDirectoryToolbar: React.FC<Props> = ({ filter, onFilter, sortBy, onSort, showMyAgency }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl shadow-md sm:shadow-xl border border-gray-200 p-4 sm:p-6 md:p-8 mb-6 sm:mb-8">
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-6 items-stretch sm:items-center justify-between">
        {/* Filter Tabs - Scrollable on mobile */}
        <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 -mx-1 px-1 sm:mx-0 sm:px-0 scrollbar-hide">
          <button
            onClick={() => onFilter('all')}
            className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-medium transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap text-sm sm:text-base flex-shrink-0 ${
              filter === 'all'
                ? 'bg-primary text-white shadow-md'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300'
            }`}
          >
            <SoftIcon name="filter" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
            {t('agencies.filterAll')}
          </button>
          <button
            onClick={() => onFilter('featured')}
            className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-medium transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap text-sm sm:text-base flex-shrink-0 ${
              filter === 'featured'
                ? 'bg-primary text-white shadow-md'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300'
            }`}
          >
            <SoftIcon name="star" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
            {t('agencies.filterFeatured')}
          </button>
          {showMyAgency && (
            <button
              onClick={() => onFilter('myAgency')}
              className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-medium transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap text-sm sm:text-base flex-shrink-0 ${
                filter === 'myAgency'
                  ? 'bg-primary text-white shadow-md'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300'
              }`}
            >
              <SoftIcon name="building" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
              {t('agencies.filterMyAgency')}
            </button>
          )}
        </div>

        {/* Sort Options */}
        <div className="w-full sm:w-auto">
          <select
            value={sortBy}
            onChange={(e) => { if (isDirectorySort(e.target.value)) onSort(e.target.value); }}
            className="w-full sm:w-auto bg-gray-50 border border-gray-200 rounded-xl sm:rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base focus:ring-2 focus:ring-primary focus:bg-white focus:border-primary transition-all"
          >
            <option value="properties">{t('agencies.sortMostProperties')}</option>
            <option value="agents">{t('agencies.sortMostAgents')}</option>
            <option value="years">{t('agencies.sortMostExperienced')}</option>
            <option value="name">{t('agencies.sortAlphabetical')}</option>
          </select>
        </div>
      </div>
    </div>
  );
};

export default AgencyDirectoryToolbar;
