import React from 'react';
import { useTranslation } from 'react-i18next';
import type { useAgencyDirectory } from '../../hooks/useAgencyDirectory';
import AgencyScoringPanel from '../AgencyScoringPanel';
import AgencyCardsSkeleton from './AgencyCardsSkeleton';
import AgencyGrid from './AgencyGrid';
import { AgenciesFailed, NoAgencies } from './AgencyNotices';

interface AgencyResultsProps {
  found: ReturnType<typeof useAgencyDirectory>;
  searching: boolean;
  mine: boolean;
  onCreate: () => void;
  /** Back to every agency. */
  onClear: () => void;
}

/** The agency cards, and what stands in for them while loading, on failure or with no match. */
const AgencyResults: React.FC<AgencyResultsProps> = ({ found, searching, mine, onCreate, onClear }) => {
  const { t } = useTranslation(['agents', 'common']);
  const { agencies, total = 0 } = found;

  if (found.isLoading) return <AgencyCardsSkeleton count={6} />;
  if (agencies.length === 0) {
    return found.isError ? <AgenciesFailed onRetry={found.retry} /> : <NoAgencies searching={searching} mine={mine} onCreate={onCreate} onClear={onClear} />;
  }
  return (
    <div className="space-y-6 sm:space-y-8">
      <AgencyScoringPanel />
      <AgencyGrid agencies={agencies} total={total} />
      {found.isLoadingMore && <AgencyCardsSkeleton count={3} />}
      {found.isError && !found.isLoadingMore && (
        <p role="alert" className="text-center text-sm text-red-700">{t('common:errors.genericError', 'An error occurred. Please try again later.')}</p>
      )}
      {found.hasMore && !found.isLoadingMore && (
        <div className="text-center">
          <button
            type="button"
            onClick={found.showMore}
            className="min-h-11 px-6 sm:px-8 py-2.5 sm:py-3 border-2 border-primary text-primary font-semibold rounded-xl hover:bg-primary hover:text-white transition-colors text-sm sm:text-base"
          >
            {t('agents:agencies.showMore', { count: total - agencies.length, defaultValue: 'Show more ({{count}})' })}
          </button>
        </div>
      )}
    </div>
  );
};

export default AgencyResults;
