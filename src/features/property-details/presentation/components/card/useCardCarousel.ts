import { useCallback, useRef, useState } from 'react';

/** A swipe of more than this many pixels turns the photo. */
const SWIPE_PX = 40;

export type SlideDirection = 'left' | 'right';

/** The card's photo carousel: arrows, dots and swipes, each with its slide direction. */
export function useCardCarousel(count: number) {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState<SlideDirection>('right');
  const touchStartX = useRef<number | null>(null);

  const next = useCallback(() => {
    setDirection('right');
    setIndex(prev => (prev + 1) % count);
  }, [count]);

  const prev = useCallback(() => {
    setDirection('left');
    setIndex(p => (p - 1 + count) % count);
  }, [count]);

  const goTo = useCallback((target: number) => {
    setDirection(target > index ? 'right' : 'left');
    setIndex(target);
  }, [index]);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  }, []);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > SWIPE_PX) {
      if (diff > 0) next();
      else prev();
    }
    touchStartX.current = null;
  }, [next, prev]);

  return { index, direction, next, prev, goTo, onTouchStart, onTouchEnd };
}
