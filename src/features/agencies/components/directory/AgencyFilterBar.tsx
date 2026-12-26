import React from 'react';
import { useTranslation } from 'react-i18next';
import { PlaceFilter } from '@/src/features/directory-places';
import { SoftIcon } from '@/src/shared/illustrations';
import { AGENCY_SORTS, type AgencySearch, type AgencySearchChange } from '../../domain/agencySearch';

interface AgencyFilterBarProps {
  search: AgencySearch;
  update: (change: AgencySearchChange) => void;
  hasAgency: boolean;
}

/** All, featured or one's own agency, the order, and the country and city. */
const AgencyFilterBar: React.FC<AgencyFilterBarProps> = ({ search, update, hasAgency }) => {
  const { t } = useTranslation('agents');

  return (
    <div className="bg-white rounded-2xl sm:rounded-2xl shadow-md sm:shadow-xl border border-gray-200 p-4 sm:p-6 md:p-8 mb-6 sm:mb-8">
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-6 items-stretch sm:items-center justify-between">
        {/* Filter Tabs - Scrollable on mobile */}
        <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 -mx-1 px-1 sm:mx-0 sm:px-0 scrollbar-hide">
          <button
            aria-pressed={search.show === 'all'}
            onClick={() => update({ show: 'all' })}
            className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-medium transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap text-sm sm:text-base flex-shrink-0 ${
              search.show === 'all'
                ? 'bg-primary text-white shadow-md'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300'
            }`}
          >
            <SoftIcon name="filter" className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
            {t('agencies.filterAll')}
          </button>
          <button
            aria-pressed={search.show === 'featured'}
            onClick={() => update({ show: 'featured' })}
            className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-medium transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap text-sm sm:text-base flex-shrink-0 ${
              search.show === 'featured'
                ? 'bg-primary text-white shadow-md'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 active:bg-gray-300'
            }`}
          >
            {t('agencies.filterFeatured')}
          </button>
          {hasAgency && (
            <button
              aria-pressed={search.show === 'mine'}
              onClick={() => update({ show: 'mine' })}
              className={`px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl sm:rounded-2xl font-medium transition-all flex items-center gap-1.5 sm:gap-2 whitespace-nowrap text-sm sm:text-base flex-shrink-0 ${
                search.show === 'mine'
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
            aria-label={t('filters.sortBy')}
            value={search.sort}
            onChange={(e) => update({ sort: AGENCY_SORTS.find((sort) => sort === e.target.value) ?? null })}
            className="select-chevron min-h-11 w-full sm:w-auto bg-gray-50 border border-gray-200 rounded-xl sm:rounded-2xl px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base focus:ring-2 focus:ring-primary focus:bg-white focus:border-primary transition-all"
          >
            <option value="properties">{t('agencies.sortMostProperties')}</option>
            <option value="agents">{t('agencies.sortMostAgents')}</option>
            <option value="years">{t('agencies.sortMostExperienced')}</option>
            <option value="name">{t('agencies.sortAlphabetical')}</option>
          </select>
        </div>
      </div>

      <div className="mt-4 border-t border-gray-100 pt-4">
        <PlaceFilter
          directory="agencies"
          place={search}
          // One's own agency is one agency wherever it is: choosing a place looks through all of them.
          onChange={({ country, city }) => update({ country: country || null, city: city || null, ...(search.show === 'mine' ? { show: null } : {}) })}
        />
      </div>
    </div>
  );
};

export default AgencyFilterBar;
