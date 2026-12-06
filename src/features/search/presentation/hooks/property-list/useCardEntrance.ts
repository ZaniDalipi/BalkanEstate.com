import { useEffect, useRef, useState } from 'react';

/** When the splash screen finished (ms since epoch), set by the app shell. */
type SplashWindow = Window & { __balkanestateSplashDone?: number };

/**
 * When the cards fly in, and when placeholders stand in for them.
 *
 * - Right after the splash screen (within 8s) the first cards fly in, for 2.5s.
 * - A change of filters shows placeholders for 800ms ("refreshing"), then the
 *   new cards fly in, for 2s. The mount itself is not a change.
 */
export function useCardEntrance(filtersKey: string) {
  const [animateCards, setAnimateCards] = useState(() => {
    const splashDone = (window as SplashWindow).__balkanestateSplashDone;
    return !!(splashDone && Date.now() - splashDone < 8000);
  });
  useEffect(() => {
    if (!animateCards) return;
    const timer = setTimeout(() => setAnimateCards(false), 2500);
    return () => clearTimeout(timer);
  }, [animateCards]);

  const [isSearchFiltering, setIsSearchFiltering] = useState(false);
  const [animateFilteredCards, setAnimateFilteredCards] = useState(false);
  const isFirstFilterRender = useRef(true);
  const filteringTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (isFirstFilterRender.current) {
      isFirstFilterRender.current = false;
      return;
    }
    setIsSearchFiltering(true);
    setAnimateFilteredCards(false);
    if (filteringTimer.current) clearTimeout(filteringTimer.current);
    filteringTimer.current = setTimeout(() => {
      setIsSearchFiltering(false);
      setAnimateFilteredCards(true);
    }, 800);
    return () => {
      if (filteringTimer.current) clearTimeout(filteringTimer.current);
    };
  }, [filtersKey]);
  useEffect(() => {
    if (!animateFilteredCards) return;
    const timer = setTimeout(() => setAnimateFilteredCards(false), 2000);
    return () => clearTimeout(timer);
  }, [animateFilteredCards]);

  return { isSearchFiltering, animateEntrance: animateCards || animateFilteredCards };
}
