import { useEffect, useRef, useState } from 'react';

/**
 * Two flags from one observer: `seen` flips on the first time the element
 * scrolls into view (and stays), `visible` follows it in and out so
 * non-essential animation can pause while it is off screen. Without
 * IntersectionObserver (old browsers, tests) both are true, so nothing is
 * left hidden.
 */
export function useInViewOnce<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T | null>(null);
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined');
  const [visible, setVisible] = useState(typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting);
      if (entry.isIntersecting) setSeen(true);
    }, { threshold });
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, seen, visible };
}
