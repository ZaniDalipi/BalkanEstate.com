import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { useAgentDirectory } from '../../hooks/useAgentDirectory';
import AgentCard from '../AgentCard';
import AgentCardsSkeleton from './AgentCardsSkeleton';

interface AgentResultsProps {
  found: ReturnType<typeof useAgentDirectory>;
  /** Drops the search text, the place and every filter; absent when there are none. */
  onClear?: () => void;
  /** Set for a search near a place. */
  nearPlace?: boolean;
}

const PANEL = 'bg-white rounded-xl shadow-md border p-8 sm:p-12 mb-8 text-center';
const BUTTON =
  'min-h-11 px-6 sm:px-8 py-2.5 sm:py-3 border-2 border-primary text-primary font-semibold rounded-lg hover:bg-primary hover:text-white transition-colors text-sm sm:text-base';

/** The agent cards, and what stands in for them while loading, on failure or with no match. */
const AgentResults: React.FC<AgentResultsProps> = ({ found, onClear, nearPlace = false }) => {
  const { t } = useTranslation(['agents', 'common']);
  const { agents, total } = found;

  if (found.isLoading) return <AgentCardsSkeleton count={6} />;
  if (agents.length === 0) {
    return (
      <div className={PANEL} role={found.isError ? 'alert' : undefined}>
        <SoftIcon name={found.isError ? 'warning' : 'users'} className="block w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-4" />
        <h3 className="text-lg sm:text-xl font-semibold text-neutral-900 mb-2">
          {found.isError ? t('common:errors.genericError', 'An error occurred. Please try again later.') : nearPlace ? t('agents:near.none', 'No agents near this place yet') : t('agents:results.noAgentsFound')}
        </h3>
        {!found.isError && <p className="text-neutral-600 text-sm sm:text-base">{nearPlace ? t('agents:near.noneHelp', 'You can still contact agents from other places.') : t('agents:results.tryAdjusting')}</p>}
        {found.isError && <button type="button" onClick={found.retry} className={`mt-4 ${BUTTON}`}>{t('agents:agencies.tryAgain')}</button>}
        {!found.isError && onClear && (
          <button type="button" onClick={onClear} className={`mt-4 ${BUTTON}`}>
            {nearPlace ? t('agents:near.showAll', 'Show all agents') : t('agents:filters.clearAllFilters')}
          </button>
        )}
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7 mb-8 sm:mb-12">
        {agents.map((agent) => <AgentCard key={agent.id} agent={agent} />)}
      </div>
      {found.isLoadingMore && <AgentCardsSkeleton count={3} />}
      {found.isError && !found.isLoadingMore && (
        <p role="alert" className="mb-3 text-center text-sm text-red-700">{t('common:errors.genericError', 'An error occurred. Please try again later.')}</p>
      )}
      {found.hasMore && !found.isLoadingMore && (
        <div className="text-center mb-12">
          <p className="text-sm text-neutral-500 mb-3">
            {t('agents:results.showing', { shown: agents.length, total, defaultValue: 'Showing {{shown}} of {{total}} agents' })}
          </p>
          <button type="button" onClick={found.showMore} className={BUTTON}>{t('agents:results.showMore', 'Show More Agents')}</button>
        </div>
      )}
    </>
  );
};

export default AgentResults;
