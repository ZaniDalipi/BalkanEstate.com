import { useEffect, useRef, useState } from 'react';

/**
 * Reveals a card when it scrolls into view, then, 300 ms + 100 ms per
 * position later, starts its progress animation (so a row fills in turn).
 */
export function useRevealOnScroll<T extends Element>(index: number) {
  const cardRef = useRef<T>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [progressAnimated, setProgressAnimated] = useState(false);

  useEffect(() => {
    let progressTimer: ReturnType<typeof setTimeout> | null = null;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          progressTimer = setTimeout(() => setProgressAnimated(true), 300 + index * 100);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.1, rootMargin: '50px' }
    );

    if (cardRef.current) {
      observer.observe(cardRef.current);
    }

    return () => {
      observer.disconnect();
      if (progressTimer) clearTimeout(progressTimer);
    };
  }, [index]);

  return { cardRef, isVisible, progressAnimated };
}
