import { useEffect, useRef, useState } from 'react';

/** Cards added per page as the list scrolls. */
export const LIST_PAGE_SIZE = 20;

/**
 * Infinite scroll for the rentals and villas lists: a page of 20, the next
 * page 400 ms after the sentinel comes within 200px (skeletons show
 * meanwhile), and back to the first page whenever the applied filters change.
 */
export function useListPages(total: number, filtersKey: string) {
    const [visibleCount, setVisibleCount] = useState(LIST_PAGE_SIZE);
    const [isLoadingMore, setIsLoadingMore] = useState(false);
    const loadMoreRef = useRef<HTMLDivElement>(null);

    useEffect(() => { setVisibleCount(LIST_PAGE_SIZE); }, [filtersKey]);

    useEffect(() => {
        if (!loadMoreRef.current) return;
        let pageTimer: ReturnType<typeof setTimeout> | null = null;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting && !isLoadingMore && visibleCount < total) {
                    setIsLoadingMore(true);
                    pageTimer = setTimeout(() => {
                        setVisibleCount(prev => Math.min(prev + LIST_PAGE_SIZE, total));
                        setIsLoadingMore(false);
                    }, 400);
                }
            },
            { rootMargin: '200px', threshold: 0 },
        );
        observer.observe(loadMoreRef.current);
        return () => {
            observer.disconnect();
            if (pageTimer) clearTimeout(pageTimer);
        };
    }, [visibleCount, total, isLoadingMore]);

    return { visibleCount, isLoadingMore, loadMoreRef };
}
