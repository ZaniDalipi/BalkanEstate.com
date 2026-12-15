import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import type { SyncSession } from '../../../domain/ingestProgress';
import { dockState } from '../../../domain/progressView';
import DockRing from './DockRing';
import DockLine from './DockLine';
import DockKeyframes from './DockKeyframes';

interface DockCardProps {
  session: SyncSession;
  onExpand: () => void;
  onDismiss: () => void;
  t: (key: string, opts?: Record<string, unknown>) => string;
}

/** One sync in the dock: ring, name, status, counts; click to expand, × to dismiss. */
const DockCard: React.FC<DockCardProps> = ({ session, onExpand, onDismiss, t }) => {
  const state = dockState(session);
  const { phase, fetched, processed, imported, updated, failed, deferred, percentage, errorMessage } = state;

  const statusLabel: string = (() => {
    switch (phase) {
      case 'error': return t('listingFeeds:dockFailed');
      case 'done': return t('listingFeeds:dockDone');
      case 'discovering': return t('listingFeeds:dockDiscovering');
      case 'syncing': return t('listingFeeds:dockSyncing', { processed, total: fetched });
    }
  })();

  return (
    <div className="bg-white rounded-2xl shadow-2xl shadow-black/15 border border-gray-200 overflow-hidden animate-slide-up">
      <button
        type="button"
        onClick={onExpand}
        className="w-full text-left px-3 sm:px-4 py-3 hover:bg-gray-50 active:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-3">
          <DockRing phase={phase} percentage={percentage} />

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-gray-900 truncate">{session.sourceName}</span>
              {(phase === 'discovering' || phase === 'syncing') && (
                <span className="relative flex h-1.5 w-1.5 flex-shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500" />
                </span>
              )}
            </div>
            <div className={`text-xs truncate ${phase === 'error' ? 'text-red-600 font-medium' : 'text-gray-500'}`}>
              {statusLabel}
            </div>
            {(imported > 0 || updated > 0 || failed > 0 || deferred > 0) && (
              <div className="flex items-center gap-2 mt-1 text-[10px] font-semibold tabular-nums">
                {imported > 0 && <span className="text-emerald-600">+{imported}</span>}
                {updated > 0 && <span className="text-blue-600">↻{updated}</span>}
                {deferred > 0 && <span className="text-amber-600 inline-flex items-center gap-0.5"><SoftIcon name="clock" className="w-3.5 h-3.5" />{deferred}</span>}
                {failed > 0 && <span className="text-red-600">✕{failed}</span>}
              </div>
            )}
            {phase === 'error' && errorMessage && (
              <div className="text-[10px] text-red-500 mt-1 line-clamp-2 leading-snug">{errorMessage}</div>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDismiss();
            }}
            aria-label={t('listingFeeds:dockDismiss')}
            className="flex-shrink-0 -mr-1 -my-2 px-2 py-2 text-gray-300 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </button>

      {/* Bottom progress bar */}
      <DockLine phase={phase} percentage={percentage} />
      <DockKeyframes />
    </div>
  );
};

export default DockCard;
