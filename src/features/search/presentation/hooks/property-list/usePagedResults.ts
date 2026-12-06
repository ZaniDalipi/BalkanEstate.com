import { useEffect, useRef, useState } from 'react';

export const ITEMS_PER_PAGE = 20;

/**
 * Pages the results in, 20 at a time, as a sentinel below the last card comes
 * within 200px of view (with a 400ms placeholder pause). A real change of
 * filters starts over; the mount keeps `initialVisibleCount`, so a list
 * brought back from the map is as deep as it was. Map moves change only the
 * list, not `filtersKey`, so they keep the depth too.
 */
export function usePagedResults(
  total: number,
  filtersKey: string,
  initialVisibleCount?: number,
  onVisibleCountChange?: (count: number) => void,
) {
  const [visibleCount, setVisibleCount] = useState(initialVisibleCount ?? ITEMS_PER_PAGE);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const isFirstFiltersKey = useRef(true);
  useEffect(() => {
    if (isFirstFiltersKey.current) {
      isFirstFiltersKey.current = false;
      return;
    }
    setVisibleCount(ITEMS_PER_PAGE);
  }, [filtersKey]);
  useEffect(() => {
    onVisibleCountChange?.(visibleCount);
  }, [visibleCount, onVisibleCountChange]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isLoadingMore && visibleCount < total) {
          setIsLoadingMore(true);
          setTimeout(() => {
            setVisibleCount(prev => prev + ITEMS_PER_PAGE);
            setIsLoadingMore(false);
          }, 400);
        }
      },
      // threshold 0 fires as soon as the sentinel enters the viewport,
      // giving a head-start so skeletons appear before the user hits the true bottom
      { threshold: 0, rootMargin: '200px' },
    );
    const currentRef = loadMoreRef.current;
    if (currentRef) observer.observe(currentRef);
    return () => {
      if (currentRef) observer.unobserve(currentRef);
    };
  }, [visibleCount, total, isLoadingMore]);

  return { visibleCount, loadMoreRef, isLoadingMore };
}
