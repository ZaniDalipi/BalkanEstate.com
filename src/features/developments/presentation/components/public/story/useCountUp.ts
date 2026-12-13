import { useLayoutEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { countUpValue } from '../../../../domain/residenceStory';

const DURATION_MS = 1400;

/**
 * Counts from 0 to `target` the first time the element is on screen. The
 * markup holds the final number (crawlers, tests); the reset to 0 happens
 * before the first paint, so it never flashes. Reduced motion, no
 * IntersectionObserver, or a figure seen once already: the number just shows.
 */
export function useCountUp<T extends HTMLElement>(target: number) {
  const ref = useRef<T>(null);
  const reduced = useReducedMotion();
  const [value, setValue] = useState(target);
  const played = useRef(false);

  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || reduced || played.current || typeof IntersectionObserver === 'undefined' || target <= 0) {
      setValue(target);
      return undefined;
    }
    let frame = 0;
    setValue(0);
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        played.current = true;
        let start: number | null = null;
        const tick = (now: number) => {
          start ??= now;
          const next = countUpValue(target, now - start, DURATION_MS);
          setValue(next);
          if (next !== target) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 }
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, reduced]);

  return { ref, value };
}
