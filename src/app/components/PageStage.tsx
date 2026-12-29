import React, { Suspense, useRef } from 'react';
import { usePageCover } from '@/src/app/navigation/pageCover/usePageCover';
import { useNavigationActivity } from '@/src/app/navigation/useNavigationActivity';
import { ErrorBoundary } from './ErrorBoundary';
import { NavigationPendingIndicator } from './NavigationPendingIndicator';
import { PageCover } from './PageCover';
import { RouteLoader } from '@/src/shared/components/ui/RouteLoader';

interface PageStageProps {
  /** The page's identity; a new key gives the page a clean mount. */
  pageKey: string;
  children: React.ReactNode;
}

/**
 * Where the routed page is shown, and how one page hands over to the next.
 *
 * The Suspense boundary sits OUTSIDE the keyed ErrorBoundary on purpose. React
 * Router renders every navigation as a React transition, and a transition
 * never hides content an existing boundary is already showing: the current
 * page stays on screen until the next page's code has loaded, then the two
 * swap in one commit. With the boundary inside the keyed tree each page got a
 * brand-new boundary, which shows its fallback at once — the page went blank,
 * a loader blinked, then the page appeared. That blink was the flicker
 * between screens. Now only a cold start, with nothing to keep on screen,
 * shows the fallback; a slow navigation gets the small top spinner instead.
 *
 * On phones and tablets a white screen with the circle covers the change, and
 * the new page appears once it is complete (`usePageCover`). Desktops keep the
 * old page in view and fade the new one in.
 */
export const PageStage: React.FC<PageStageProps> = ({ pageKey, children }) => (
  <>
    <PageChangeProgress />
    <Suspense fallback={<RouteLoader />}>
      <ErrorBoundary level="route" key={pageKey}>
        <div className="be-page-fade h-full">{children}</div>
      </ErrorBoundary>
    </Suspense>
  </>
);

/** On its own, so that a tick of the loading state never re-renders the page. */
const PageChangeProgress: React.FC = () => {
  const loading = useNavigationActivity();
  const covered = usePageCover(loading);
  // The page has appeared complete: what it still fetches out of view is not
  // announced with a second circle on top of it.
  const announced = useRef(false);
  if (covered) announced.current = true;
  else if (!loading) announced.current = false;

  if (covered) return <PageCover />;
  return <NavigationPendingIndicator loading={loading && !announced.current} />;
};
