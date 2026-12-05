import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Agent } from '@/types';
import { SoftIcon } from '@/src/shared/illustrations';
import AgentCard from '../AgentCard';
import AgentScoringPanel from '../AgentScoringPanel';

interface Props {
  loading: boolean;
  totalAgents: number;
  filteredAgents: Agent[];
  searchQuery: string;
  onClearSearch: () => void;
  visibleCount: number;
  onShowMore: () => void;
}

/** The listed agents: a heading with the count, the scoring explainer, the cards and "show more". */
const DirectoryResults: React.FC<Props> = ({
  loading, totalAgents, filteredAgents, searchQuery, onClearSearch, visibleCount, onShowMore,
}) => {
  const { t } = useTranslation(['agents']);
  return (
    <>
      <div className="mb-8">
        <h2 className="text-2xl sm:text-3xl font-bold text-neutral-900 mb-2">
          {t('agents:results.title')}
        </h2>
        <p className="text-neutral-600 text-sm sm:text-base">
          {searchQuery ? (
            <>
              {filteredAgents.length !== 1
                ? t('agents:results.showingMatchingPlural', { count: filteredAgents.length, query: searchQuery })
                : t('agents:results.showingMatching', { count: filteredAgents.length, query: searchQuery })}
              {filteredAgents.length > 0 && (
                <button
                  onClick={onClearSearch}
                  className="ml-2 text-primary hover:underline font-semibold"
                >
                  {t('agents:search.clearSearch')}
                </button>
              )}
            </>
          ) : (
            <>
              {t('agents:results.description', { count: totalAgents })}
            </>
          )}
        </p>
      </div>

      {/* Scoring panel — only when agents are loaded */}
      {!loading && totalAgents > 0 && (
        <AgentScoringPanel className="mb-8" defaultCollapsed={false} />
      )}

      {/* Agent Cards Grid */}
      {loading ? (
        <div className="bg-white rounded-xl shadow-md border p-8 sm:p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-neutral-600">{t('agents:loading')}</p>
        </div>
      ) : filteredAgents.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md border p-8 sm:p-12 text-center">
          <SoftIcon name="users" className="block w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4" />
          <h3 className="text-lg sm:text-xl font-semibold text-neutral-900 mb-2">{t('agents:results.noAgentsFound')}</h3>
          <p className="text-neutral-600 text-sm sm:text-base">
            {t('agents:results.tryAdjusting')}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7 mb-8 sm:mb-12">
            {filteredAgents.slice(0, visibleCount).map((agent) => (
              <AgentCard key={agent.id} agent={agent} />
            ))}
          </div>

          {/* Show More Button - only if there are more agents to show */}
          {filteredAgents.length > visibleCount && (
            <div className="text-center mb-12">
              <p className="text-sm text-neutral-500 mb-3">
                {t('agents:results.showing', {
                  shown: visibleCount,
                  total: filteredAgents.length,
                  defaultValue: 'Showing {{shown}} of {{total}} agents'
                })}
              </p>
              <button
                onClick={onShowMore}
                className="px-6 sm:px-8 py-2.5 sm:py-3 border-2 border-primary text-primary font-semibold rounded-lg hover:bg-primary hover:text-white transition-colors text-sm sm:text-base"
              >
                {t('agents:results.showMore', 'Show More Agents')}
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
};

export default DirectoryResults;
