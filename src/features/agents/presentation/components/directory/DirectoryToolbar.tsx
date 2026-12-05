import React from 'react';
import { useTranslation } from 'react-i18next';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { UserCircleIcon } from '@/constants';
import type { SortOption } from '../../../domain/agentDirectory';

interface Props {
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  /** The signed-in agent's own profile id, for "My Agent Profile". */
  myAgentId?: string;
  showFilters: boolean;
  onToggleFilters: () => void;
  filterCount: number;
}

/** The order of the agents, the agent's own profile link, and the filters toggle with its count. */
const DirectoryToolbar: React.FC<Props> = ({ sortBy, onSortChange, myAgentId, showFilters, onToggleFilters, filterCount }) => {
  const { t } = useTranslation(['agents']);
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-sm font-medium text-gray-700">{t('agents:filters.sortBy')}</span>
        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value as SortOption)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary"
        >
          <option value="rating">{t('agents:filters.highestRated')}</option>
          <option value="experience">{t('agents:filters.mostExperienced')}</option>
          <option value="sales">{t('agents:filters.mostSales')}</option>
          <option value="licensed">{t('agents:filters.licensedFirst', 'Licensed First')}</option>
          <option value="name">{t('agents:filters.nameAZ')}</option>
        </select>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        {/* My Agent Profile button - shown when current user is an agent */}
        {myAgentId && (
          <button
            onClick={() => {
              navigate(paths.agent(myAgentId));
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm"
          >
            <UserCircleIcon className="w-4 h-4" />
            {t('agents:filters.myAgentProfile', 'My Agent Profile')}
          </button>
        )}
      <button
        onClick={onToggleFilters}
        className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors text-sm font-medium"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
        </svg>
        {showFilters ? t('agents:filters.hideFilters') : t('agents:filters.showFilters')}
        {filterCount > 0 && (
          <span className="bg-primary text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {filterCount}
          </span>
        )}
      </button>
      </div>
    </div>
  );
};

export default DirectoryToolbar;
