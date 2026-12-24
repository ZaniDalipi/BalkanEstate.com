import { useRef, useState } from 'react';
import type React from 'react';
import { useShortLandscape } from '@/src/shared/hooks/useMediaQuery';

/**
 * The desktop column's folding on scroll.
 *
 * - Scrolling down the results folds the filter panel away, so the list gets the room.
 * - A phone held sideways has ~400px for the whole column: there the manual
 *   search controls tuck away while the results scroll down, and come back
 *   on the way up or at the top.
 */
export function useListScrollFold(searchMode: 'manual' | 'ai') {
  const [isFiltersCollapsed, setIsFiltersCollapsed] = useState(true);
  const lastListScrollTop = useRef(0);
  const isShortLandscape = useShortLandscape();
  const [areControlsTucked, setAreControlsTucked] = useState(false);

  const handleListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const top = e.currentTarget.scrollTop;
    const delta = top - lastListScrollTop.current;
    lastListScrollTop.current = top;
    if (!isFiltersCollapsed && delta > 0 && top > 24) setIsFiltersCollapsed(true);
    // Fold on the first real move down so the results get the screen at once.
    if (top <= 8 || delta < -6) setAreControlsTucked(false);
    else if (delta > 2) setAreControlsTucked(true);
  };

  return {
    isFiltersCollapsed,
    toggleFilters: () => setIsFiltersCollapsed(!isFiltersCollapsed),
    handleListScroll,
    tuckControls: isShortLandscape && areControlsTucked && searchMode === 'manual',
  };
}
