import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { useListingIngestProgressContext } from '../context/ListingIngestProgressContext';
import { sourceForSession } from '../../domain/ingestProgress';
import ListingIngestProgressModal from './ListingIngestProgressModal';
import ListingPreviewModal from './ListingPreviewModal';
import FetchingCard from './dock/FetchingCard';
import DockCard from './dock/DockCard';

/**
 * Floating dock — fixed bottom-right pill that shows whenever any listing-source
 * sync is running or recently finished. Click it to expand into the full modal.
 *
 * Stays visible across navigations (mounted at the app root) so the user can
 * close the feeds page, browse properties, etc. while their feed syncs.
 */
const ListingIngestDock: React.FC = () => {
  const { t } = useTranslation(['listingFeeds']);
  const {
    sessions,
    dismissSession,
    fetchingPreviews,
    pendingPreview,
    confirmPreview,
    cancelPreview,
  } = useListingIngestProgressContext();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Schedule auto-dismiss 15s after a session is marked done — unless the
  // user has the modal open. Done state is set by the backend's final
  // progress event (event.done === true) which the context applies directly.
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    for (const session of sessions.values()) {
      if (session.isDone && expandedId !== session.sourceId) {
        timers.push(setTimeout(() => dismissSession(session.sourceId), 15_000));
      }
    }
    return () => timers.forEach(clearTimeout);
  }, [sessions, dismissSession, expandedId]);

  const sessionsArr = useMemo(() => Array.from(sessions.values()), [sessions]);
  const fetchingArr = useMemo(() => Array.from(fetchingPreviews.values()), [fetchingPreviews]);
  const expandedSession = expandedId ? sessions.get(expandedId) : undefined;

  const handleConfirmPreview = useCallback(
    (approvedIds: string[]) => { confirmPreview(approvedIds); },
    [confirmPreview]
  );

  // Render whenever there's any active state — sync session, in-flight
  // preview fetch, or a queued review modal. Otherwise no DOM at all.
  const hasAnyActivity =
    sessionsArr.length > 0 || fetchingArr.length > 0 || pendingPreview != null;
  if (!hasAnyActivity) return null;
  if (typeof document === 'undefined') return null;

  // Portal both the floating dock and the expanded modal to <body> so they
  // float above any transformed/scrolled ancestor instead of being trapped
  // inside it.
  return createPortal(
    <>
      <div
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[4000] flex flex-col gap-2 max-w-[calc(100vw-2rem)] sm:max-w-sm"
        aria-live="polite"
        aria-atomic="false"
      >
        {fetchingArr.map((fetching) => (
          <FetchingCard key={`fetching-${fetching.sourceId}`} fetching={fetching} />
        ))}
        {sessionsArr.map((session) => (
          <DockCard
            key={session.sourceId}
            session={session}
            onExpand={() => setExpandedId(session.sourceId)}
            onDismiss={() => dismissSession(session.sourceId)}
            t={t}
          />
        ))}
      </div>

      {expandedSession && (
        <ListingIngestProgressModal
          source={sourceForSession(expandedSession)}
          isOpen={!!expandedSession}
          isRunning={!expandedSession.isDone}
          session={expandedSession}
          finalStats={expandedSession.finalStats}
          onClose={() => {
            if (expandedSession.isDone) dismissSession(expandedSession.sourceId);
            setExpandedId(null);
          }}
          onMinimize={() => setExpandedId(null)}
        />
      )}

      {pendingPreview && (
        <ListingPreviewModal
          sourceName={pendingPreview.sourceName}
          previewId={pendingPreview.previewId}
          items={pendingPreview.items}
          newOnly={pendingPreview.newOnly}
          onConfirm={handleConfirmPreview}
          onCancel={cancelPreview}
          isConfirming={false}
        />
      )}
    </>,
    document.body
  );
};

export default ListingIngestDock;
