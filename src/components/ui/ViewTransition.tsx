import React, { memo, useRef, useCallback } from 'react';
import { installNavigationHistory } from '@/app/navigation/navHistory';
import { watchTaps } from '@/app/navigation/pageCover/tappedPhoto';
import { useSwipeBack } from '@/app/navigation/useSwipeBack';

// Patch history and start tracking direction before the router is created, so
// our popstate listener runs ahead of React Router's own.
installNavigationHistory();
watchTaps();

// ============================================================================
// ViewTransition — the page wrapper
// ============================================================================

interface ViewTransitionProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Wrapper around the active page.
 *
 * It animates nothing itself: `PageStage` covers the change with a white
 * loading screen on phones and fades the new page in on desktops. The browser's View
 * Transitions API is deliberately not used: it holds the document's rendering
 * suspended until the new page has committed, so a tap visibly did nothing.
 *
 * What it provides is a stable node for the edge-swipe back gesture to bind to.
 */
export const ViewTransition = memo(function ViewTransition({
  children,
  className = '',
}: ViewTransitionProps) {
  const nodeRef = useRef<HTMLDivElement>(null);

  const goBack = useCallback(() => {
    window.history.back();
  }, []);
  useSwipeBack(nodeRef, goBack);

  return (
    // No `key` here on purpose: the wrapper must outlive the view so the swipe
    // listeners stay bound to a stable node. Remounting on view change is the
    // job of the keyed ErrorBoundary inside it.
    <div ref={nodeRef} className={`h-full ${className}`}>
      {children}
    </div>
  );
});

export default ViewTransition;
