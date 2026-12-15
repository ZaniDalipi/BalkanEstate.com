import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Which photo is showing. Moving to another one calls `resetView` first (zoom and
 * drawing are per photo), and reports the new index (e.g. to put it in the URL).
 */
export function useViewerNavigation(
  count: number,
  startIndex: number,
  resetView: () => void,
  onIndexChange?: (index: number) => void,
) {
  const [currentIndex, setCurrentIndex] = useState(startIndex);

  const goNext = useCallback(() => {
    resetView();
    setCurrentIndex(i => (i + 1) % count);
  }, [count, resetView]);

  const goPrev = useCallback(() => {
    resetView();
    setCurrentIndex(i => (i - 1 + count) % count);
  }, [count, resetView]);

  const onIndexChangeRef = useRef(onIndexChange);
  onIndexChangeRef.current = onIndexChange;
  const reportedIndexRef = useRef(startIndex);
  useEffect(() => {
    if (reportedIndexRef.current === currentIndex) return;
    reportedIndexRef.current = currentIndex;
    onIndexChangeRef.current?.(currentIndex);
  }, [currentIndex]);

  return { currentIndex, goNext, goPrev };
}
