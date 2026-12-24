import { useCallback, useEffect, useState } from 'react';
import { useScrollDirection } from '@/src/shared/hooks/useScrollDirection';
import { useShortLandscape } from '@/src/shared/hooks/useMediaQuery';

/**
 * The list header folding out of the way. The desktop filter panel starts
 * folded and folds itself again once the visitor scrolls down the results;
 * on a phone held sideways (~400px tall) the header and filters hide while
 * scrolling down and come back on the way up (`tuckListChrome`).
 */
export function useListChromeFold() {
    const [isDesktopFiltersCollapsed, setIsDesktopFiltersCollapsed] = useState(true);
    const { onScroll: handleListScroll, isScrollingDown: isListScrollingDown } = useScrollDirection();
    const isShortLandscape = useShortLandscape();
    const tuckListChrome = isShortLandscape && isListScrollingDown;

    useEffect(() => {
        if (isListScrollingDown) setIsDesktopFiltersCollapsed(true);
    }, [isListScrollingDown]);

    const toggleDesktopFilters = useCallback(() => setIsDesktopFiltersCollapsed(c => !c), []);

    return { isDesktopFiltersCollapsed, toggleDesktopFilters, handleListScroll, tuckListChrome };
}
