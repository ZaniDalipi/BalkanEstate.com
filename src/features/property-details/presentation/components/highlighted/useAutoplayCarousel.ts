import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mountedSlides } from '../../../domain/highlightedCard';

const AUTOPLAY_MS = 3000;
const SWIPE_PX = 50;

/**
 * A photo carousel that moves on by itself every 3 s, except while hovered or off
 * screen (e.g. the list has slid away behind the map on a phone). Any manual change
 * (arrow, dot, swipe) stops the autoplay for good.
 */
export function useAutoplayCarousel(count: number, cardRef: React.RefObject<HTMLElement>, isHovered: boolean) {
  const [current, setCurrent] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const touchStartX = useRef<number | null>(null);

  const previousIndexRef = useRef(0);
  const [previous, setPrevious] = useState(0);
  useEffect(() => {
    setPrevious(previousIndexRef.current);
    previousIndexRef.current = current;
  }, [current]);
  const mounted = useMemo(() => mountedSlides(current, previous, count), [current, previous, count]);

  const [isOnScreen, setIsOnScreen] = useState(true);
  useEffect(() => {
    const el = cardRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setIsOnScreen(entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, [cardRef]);

  useEffect(() => {
    if (!isAutoPlaying || !isOnScreen || count <= 1) return;
    const interval = setInterval(() => {
      if (!isHovered) setCurrent(prev => (prev + 1) % count);
    }, AUTOPLAY_MS);
    return () => clearInterval(interval);
  }, [isAutoPlaying, isOnScreen, isHovered, count]);

  const prev = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsAutoPlaying(false);
    setCurrent(i => (i - 1 + count) % count);
  }, [count]);

  const next = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    setIsAutoPlaying(false);
    setCurrent(i => (i + 1) % count);
  }, [count]);

  const goTo = useCallback((e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    setIsAutoPlaying(false);
    setCurrent(index);
  }, []);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  }, []);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > SWIPE_PX) {
      setIsAutoPlaying(false);
      setCurrent(i => (diff > 0 ? (i + 1) % count : (i - 1 + count) % count));
    }
    touchStartX.current = null;
  }, [count]);

  return { current, mounted, prev, next, goTo, onTouchStart, onTouchEnd };
}
