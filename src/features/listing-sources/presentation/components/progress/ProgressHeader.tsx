import React from 'react';
import { useTranslation } from 'react-i18next';
import { SoftIcon } from '@/src/shared/illustrations';
import type { ProgressCounts, ProgressPhase } from '../../../domain/progressView';

interface Props { name: string; phase: ProgressPhase; stats: ProgressCounts; sourceHost: string }

/** The feed's name, a status dot, the phase in words and the feed's host. */
const ProgressHeader: React.FC<Props> = ({ name, phase, stats, sourceHost }) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  return (
    <div className="flex items-center gap-3 pr-8">
      <SoftIcon name="globe" className="w-10 h-10 flex-shrink-0" />
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-bold text-gray-900 truncate leading-tight">{name}</h2>
        <div className="flex items-center gap-1.5 mt-0.5">
          <span className={`inline-block w-1.5 h-1.5 rounded-full flex-shrink-0 ${
            phase === 'error' ? 'bg-red-500' :
            phase === 'finished' ? 'bg-emerald-500' :
            'bg-emerald-400 animate-pulse'
          }`}/>
          <span className="text-xs text-gray-500 truncate">
            {phase === 'discovering' ? t('phaseDiscovering')
             : phase === 'syncing' ? t('phaseSyncing', { processed: stats.processed, total: stats.fetched })
             : phase === 'finished' ? t('phaseFinished')
             : t('phaseError')}
          </span>
          {sourceHost && <><span className="text-gray-300 text-xs">·</span><span className="text-xs text-gray-400 truncate">{sourceHost}</span></>}
        </div>
      </div>
    </div>
  );
};

export default ProgressHeader;
