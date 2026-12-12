import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '@/shared/components/ui/Modal';
import type { SyncSession } from '../../domain/ingestProgress';
import type { IngestStats, ListingSource } from '../../data/listingSourceApi';
import { feedHost, percentDone, progressCounts, progressPhase } from '../../domain/progressView';
import { useDirectIngestProgress } from '../hooks/useDirectIngestProgress';
import ProgressHeader from './progress/ProgressHeader';
import CrawlHero from './progress/CrawlHero';
import ProgressBar from './progress/ProgressBar';
import SyncErrorBanner from './progress/SyncErrorBanner';
import StatRow, { type StatItem } from './progress/StatRow';
import MonthlyQuotaCard from './progress/MonthlyQuotaCard';
import LiveFeed from './progress/LiveFeed';
import CompletionBanners from './progress/CompletionBanners';
import ProgressFooter from './progress/ProgressFooter';
import ProgressKeyframes from './progress/ProgressKeyframes';

interface Props {
  source: ListingSource;
  isOpen: boolean;
  isRunning: boolean;
  session?: SyncSession;
  finalStats?: IngestStats;
  onClose: () => void;
  onMinimize: () => void;
  onRetry?: () => void;
}

/** A feed's fetch / import as it runs: phase, counts, the listings processed, then the result. */
const ListingIngestProgressModal: React.FC<Props> = ({
  source, isOpen, isRunning, session, finalStats, onClose, onMinimize, onRetry,
}) => {
  const { t } = useTranslation(['listingFeeds', 'common']);
  const direct = useDirectIngestProgress(source.id, isOpen);

  // Prefer direct socket data over session data (more reliable)
  const current = direct.event ?? session?.current ?? null;
  const recentItems = direct.items.length > 0 ? direct.items : (session?.recentItems ?? []);
  const resolvedFinalStats = finalStats ?? session?.finalStats;

  const stats = useMemo(() => progressCounts(current, resolvedFinalStats), [current, resolvedFinalStats]);
  const monthlyUsage = current?.monthlyUsage ?? resolvedFinalStats?.monthlyUsage;
  const pct = percentDone(stats);
  const errorMessage = current?.message ?? resolvedFinalStats?.errors?.[0];
  const isDone = Boolean(direct.event?.done) || session?.isDone || !isRunning;
  const phase = progressPhase(isDone, errorMessage, stats);
  const sourceHost = feedHost(source.baseUrl);

  const statItems: StatItem[] = [
    { label: t('statScanned'),  value: stats.fetched,   color: 'text-gray-600',    bgActive: 'bg-gray-100',    ringActive: 'ring-gray-300',    icon: 'globe'    },
    { label: t('statNew'),      value: stats.imported,  color: 'text-emerald-600', bgActive: 'bg-emerald-50',  ringActive: 'ring-emerald-300', icon: 'plus'     },
    { label: t('statUpdated'),  value: stats.updated,   color: 'text-blue-600',    bgActive: 'bg-blue-50',     ringActive: 'ring-blue-300',    icon: 'refresh'  },
    { label: t('statQueued'),   value: stats.deferred,  color: 'text-amber-600',   bgActive: 'bg-amber-50',    ringActive: 'ring-amber-300',   icon: 'clock'    },
    { label: t('statFailed'),   value: stats.failed,    color: 'text-red-500',     bgActive: 'bg-red-50',      ringActive: 'ring-red-300',     icon: 'warning'  },
  ];

  // User-owned feeds don't publish: new/updated listings went to the review queue.
  const reviewMode = Boolean(resolvedFinalStats?.reviewMode ?? current?.reviewMode);

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="2xl">
      <div className="space-y-4 -mt-1">
        <ProgressHeader name={source.name} phase={phase} stats={stats} sourceHost={sourceHost} />
        <CrawlHero
          phase={phase}
          fetched={stats.fetched}
          processed={stats.processed}
          currentTitle={current?.currentItem?.title}
          currentUrl={current?.currentItem?.url}
          sourceHost={sourceHost}
        />
        {phase !== 'error' && <ProgressBar phase={phase} stats={stats} pct={pct} />}
        {phase === 'error' && errorMessage && <SyncErrorBanner errorMessage={errorMessage} />}
        <StatRow items={statItems} />
        {monthlyUsage && monthlyUsage.monthlyAllowance > 0 && (
          <MonthlyQuotaCard monthlyUsage={monthlyUsage} deferred={stats.deferred} />
        )}
        <LiveFeed recentItems={recentItems} isRunning={isRunning} phase={phase} />
        {phase === 'finished' && (
          <CompletionBanners
            reviewMode={reviewMode}
            queuedForReview={stats.imported + stats.updated}
            imported={stats.imported}
            incompleteCount={resolvedFinalStats?.incompleteCount ?? 0}
            onClose={onClose}
          />
        )}
        <ProgressFooter isRunning={isRunning} phase={phase} onClose={onClose} onMinimize={onMinimize} onRetry={onRetry} />
      </div>
      <ProgressKeyframes />
    </Modal>
  );
};

export default ListingIngestProgressModal;
