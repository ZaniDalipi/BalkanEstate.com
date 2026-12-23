import type { CSSProperties, KeyboardEvent } from 'react';
import { useEffect, useRef, useState } from 'react';

/** True once the element has scrolled 10 % into view (then stays true). */
export function useRevealOnScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { threshold: 0.1 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return { ref, visible };
}

/** The card's springy rise, the 1st first, then 2nd and 3rd 0.15 s apart. */
export function revealStyle(visible: boolean, rank: number): CSSProperties {
  const delay = rank === 0 ? '0s' : rank === 1 ? '0.15s' : '0.3s';
  return {
    opacity: visible ? 1 : 0,
    transform: visible ? 'translateY(0) scale(1)' : 'translateY(80px) scale(0.9)',
    transition: `opacity 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) ${delay}, transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) ${delay}`,
  };
}

/** Enter or Space activates a card that acts as a button. */
export function activateOnKey(e: KeyboardEvent, activate: () => void) {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); }
}
