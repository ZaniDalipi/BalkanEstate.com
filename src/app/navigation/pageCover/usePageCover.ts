import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { onRouteChange, routerLocationIsInPage, routerLocationKey, routerScreenKey } from '@/src/app/router/navigation';
import { consumeBrowserAnimated, consumeNavigationDirection } from '../navHistory';
import { pageInViewReady } from './pageInView';
import { COVERED_PAGES_QUERY, coverDone } from './pageCover';
import { releaseSwipe } from './swipeRelease';

const TICK_MS = 50;

/**
 * Whether the white loading screen covers the pages: from the tap until the
 * next page is complete (`coverDone`). `fetching`: requests are
 * still under way.
 *
 * Phones and tablets only, and only for a change of page: a filter, a tab, a
 * sheet or a language switch keeps the page in view. Safari's and Android's own
 * back gesture has already shown the previous page, so nothing covers it.
 */
export function usePageCover(fetching: boolean): boolean {
  // Inside the router tree this is the page showing, not the one asked for.
  const { key } = useLocation();
  const [covered, setCovered] = useState(false);
  const change = useRef<{ since: number; arrivedAt: number | null }>({ since: 0, arrivedAt: null });
  const stillFetching = useRef(fetching);
  stillFetching.current = fetching;

  useEffect(() => {
    let screen = routerScreenKey();
    return onRouteChange(() => {
      const next = routerScreenKey();
      const moved = next !== screen;
      screen = next;
      // Taken for every navigation, so none is left over for the next one.
      consumeNavigationDirection();
      const animatedByBrowser = consumeBrowserAnimated();
      if (!moved || routerLocationIsInPage()) return;
      if (animatedByBrowser || !window.matchMedia?.(COVERED_PAGES_QUERY).matches) {
        setCovered(false);
        return;
      }
      change.current = { since: performance.now(), arrivedAt: null };
      setCovered(true);
    });
  }, []);

  useLayoutEffect(() => {
    if (key === routerLocationKey()) change.current.arrivedAt = performance.now();
  }, [key]);

  useLayoutEffect(() => {
    if (!covered) return;
    releaseSwipe();
    const timer = window.setInterval(() => {
      const done = coverDone({
        ...change.current,
        now: performance.now(),
        fetching: stillFetching.current,
        inViewReady: pageInViewReady(document.getElementById('main-content') ?? document),
      });
      if (done) setCovered(false);
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [covered]);

  return covered;
}
