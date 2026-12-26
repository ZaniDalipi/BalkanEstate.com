import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '@/context/AppContext';
import { UserCircleIcon } from '@/constants';
import { navigate } from '@/src/app/router/navigation';
import { paths } from '@/src/app/router/paths';
import { PlaceFilter } from '@/src/features/directory-places';
import { AGENT_SORTS, activeAgentFilters, type AgentSearch, type AgentSearchChange } from '../../domain/agentSearch';
import { hasPlace } from '../../domain/agentPlace';
import AgentFilterPanel from './AgentFilterPanel';

interface AgentFilterBarProps {
  search: AgentSearch;
  update: (change: AgentSearchChange) => void;
}

/** Sort order, the way to one's own profile, the country and city, and the filters behind a button. */
const AgentFilterBar: React.FC<AgentFilterBarProps> = ({ search, update }) => {
  const { t } = useTranslation('agents');
  const { state } = useAppContext();
  const [showFilters, setShowFilters] = useState(false);
  const active = activeAgentFilters(search);

  return (
    <div className="mb-6">
      <div className="bg-white rounded-xl shadow-md border border-gray-200 p-4 sm:p-6">
        {/* Top Row: Sort and Filters Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="text-sm font-medium text-gray-700">{t('agents:filters.sortBy')}</span>
            <select
              aria-label={t('agents:filters.sortBy')}
              value={search.sort}
              onChange={(e) => update({ sort: AGENT_SORTS.find((sort) => sort === e.target.value) ?? null })}
              className="select-chevron min-h-11 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-primary focus:border-primary"
            >
              <option value="rating">{t('agents:filters.highestRated')}</option>
              <option value="experience">{t('agents:filters.mostExperienced')}</option>
              <option value="sales">{t('agents:filters.mostSales')}</option>
              <option value="licensed">{t('agents:filters.licensedFirst', 'Licensed First')}</option>
              <option value="name">{t('agents:filters.nameAZ')}</option>
              {(hasPlace(search) || search.sort === 'nearest') && <option value="nearest">{t('agents:filters.nearest', 'Nearest first')}</option>}
            </select>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* My Agent Profile button - shown when current user is an agent */}
            {state.currentUser?.role === 'agent' && state.currentUser?.agentId && (
              <button
                onClick={() => {
                  navigate(paths.agent(state.currentUser!.agentId!));
                }}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium shadow-sm"
              >
                <UserCircleIcon className="w-4 h-4" />
                {t('agents:filters.myAgentProfile', 'My Agent Profile')}
              </button>
            )}
          <button
            aria-expanded={showFilters}
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors text-sm font-medium"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
            {showFilters ? t('agents:filters.hideFilters') : t('agents:filters.showFilters')}
            {active > 0 && (
              <span className="bg-primary text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {active}
              </span>
            )}
          </button>
          </div>
        </div>

        {/* "Agents near here" already has its place, in the header. */}
        {!hasPlace(search) && (
          <div className="mt-4 border-t border-gray-100 pt-4">
            <PlaceFilter
              directory="agents"
              place={{ country: search.inCountry, city: search.inCity }}
              onChange={({ country, city }) => update({ inCountry: country || null, inCity: city || null })}
            />
          </div>
        )}

        {showFilters && <AgentFilterPanel search={search} update={update} />}
      </div>
    </div>
  );
};

export default AgentFilterBar;
