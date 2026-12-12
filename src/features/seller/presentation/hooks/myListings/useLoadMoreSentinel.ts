/**
 * Loads the next chunk when the sentinel comes within 600px of the viewport.
 * Re-created after each chunk so it keeps loading while the sentinel stays visible.
 */
import { useEffect, useRef } from 'react';

export const useLoadMoreSentinel = (canLoad: boolean, loaded: number, loadMore: () => void) => {
    const sentinelRef = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
        const sentinel = sentinelRef.current;
        if (!sentinel || !canLoad) return;
        const observer = new IntersectionObserver(
            entries => { if (entries[0]?.isIntersecting) loadMore(); },
            { rootMargin: '600px 0px' },
        );
        observer.observe(sentinel);
        return () => observer.disconnect();
    }, [canLoad, loaded, loadMore]);
    return sentinelRef;
};
