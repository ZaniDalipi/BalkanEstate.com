import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

/** Below this width the menu stands above the content instead of beside it. */
const BESIDE = '(min-width: 1024px)';

/**
 * Brings what was opened (`part`) into view where the menu stands above it, so
 * a link or a tap on the menu does not leave the reader looking at the menu.
 * Undefined means that nothing was chosen: the page stays at its top.
 */
export function useShowOpenedPart<T extends HTMLElement>(part: string | undefined) {
  const ref = useRef<T>(null);
  const still = useReducedMotion();
  useEffect(() => {
    if (!part || window.matchMedia(BESIDE).matches) return undefined;
    // After the page's own scroll to the top
    const timer = window.setTimeout(() => ref.current?.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' }), 150);
    return () => window.clearTimeout(timer);
  }, [part, still]);
  return ref;
}
