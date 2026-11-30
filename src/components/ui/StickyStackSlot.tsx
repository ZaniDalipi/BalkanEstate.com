import React, { useLayoutEffect, useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { stackOffsetPx, stackScaleTarget } from '@/src/shared/utils/stackScale';
import { findScrollParent } from '@/src/shared/utils/scrollParent';

interface StickyStackSlotProps {
  index: number;
  total: number;
  /** The list runs the shrink in CSS (`useScrollStackTimeline` on the parent). */
  cssDriven?: boolean;
  children: React.ReactNode;
}

const SLOT = 'sticky top-0 flex min-h-[78vh] items-center justify-center px-4 sm:min-h-[88vh]';

/**
 * One card of a scroll stack (like the featured listings on the home page):
 * it sticks near the top while the next card slides up over it, and shrinks a
 * little as it is covered. With reduced motion the cards simply scroll.
 */
export const StickyStackSlot: React.FC<StickyStackSlotProps> = ({ cssDriven = false, ...props }) => {
  const reduce = useReducedMotion();
  if (reduce) return <div className="px-4 py-3">{props.children}</div>;
  return cssDriven ? <CssSlot {...props} /> : <MotionSlot {...props} />;
};

/** The shrink is a CSS scroll-driven animation (index.css → sticky scroll stacks). */
const CssSlot: React.FC<Omit<StickyStackSlotProps, 'cssDriven'>> = ({ index, total, children }) => (
  <div className={SLOT}>
    <div
      className="be-stack-card relative w-full origin-top"
      style={{ '--stack-scale': stackScaleTarget(index, total), top: stackOffsetPx(index) } as React.CSSProperties}
    >
      {children}
    </div>
  </div>
);

/**
 * Fallback for browsers without scroll-driven animations. The page scrolls
 * `<main>`, not the window, so the progress is read from whichever element
 * really scrolls.
 */
const MotionSlot: React.FC<Omit<StickyStackSlotProps, 'cssDriven'>> = ({ index, total, children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLElement | null>(null);
  // Before useScroll's own effect, so it listens to the real scroller from the start.
  useLayoutEffect(() => {
    // The page's real scroller; on an ordinary window-scrolled page, the document (framer's own default).
    scroller.current = findScrollParent(ref.current) ?? document.documentElement;
  }, []);
  const { scrollYProgress } = useScroll({ target: ref, container: scroller, offset: ['start start', 'end start'] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, stackScaleTarget(index, total)]);
  return (
    <div ref={ref} className={SLOT}>
      <motion.div style={{ scale, top: stackOffsetPx(index) }} className="relative w-full origin-top">
        {children}
      </motion.div>
    </div>
  );
};
