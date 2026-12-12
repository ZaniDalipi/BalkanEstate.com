import React from 'react';
import { useTranslation } from 'react-i18next';
import type { ProgressCounts, ProgressPhase } from '../../../domain/progressView';

interface Props { phase: Exclude<ProgressPhase, 'error'>; stats: ProgressCounts; pct: number }

/** Processed of total, sweeping while still discovering, full when finished. */
const ProgressBar: React.FC<Props> = ({ phase, stats, pct }) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>{stats.fetched > 0 ? t('processedOfTotal', { processed: stats.processed, total: stats.fetched }) : t('progressSearching')}</span>
          <span className="font-bold text-gray-700 tabular-nums">{phase === 'discovering' ? '…' : `${pct}%`}</span>
        </div>
        <div className="relative h-2 bg-gray-100 rounded-full overflow-hidden">
          {phase === 'discovering' ? (
            <div className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-emerald-400 to-transparent"
                 style={{ animation: 'scan-sweep 1.6s ease-in-out infinite' }}/>
          ) : (
            <>
              <div className={`h-full rounded-full transition-all duration-500 ease-out ${
                phase === 'finished' ? 'bg-emerald-500' : 'bg-gradient-to-r from-emerald-400 to-blue-500'
              }`} style={{ width: `${phase === 'finished' ? 100 : pct}%` }}/>
              {phase === 'syncing' && (
                <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                     style={{ animation: 'shimmer 1.8s linear infinite' }}/>
              )}
            </>
          )}
        </div>
      </div>
  );
};

export default ProgressBar;
