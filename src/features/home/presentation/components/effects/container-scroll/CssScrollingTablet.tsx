import React, { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { useTabletTilt } from './useTabletTilt';
import { TabletCard } from './TabletCard';
import '../../../../../../components/ui/container-scroll/tabletScroll.css';

/** True where the browser can tie an animation to scrolling (Chrome, Safari 26+). */
export const supportsScrollTimeline = (): boolean =>
  typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('animation-timeline: view()');

/**
 * The desktop tablet with its scroll tilt run by the browser (see tabletScroll.css),
 * so it moves exactly with the scroll in Safari too. Script only adds the lean
 * toward the mouse, on a wrapper, so the two never fight over one transform.
 */
export const CssScrollingTablet: React.FC<{ titleComponent: React.ReactNode; children: React.ReactNode }> = ({ titleComponent, children }) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion() ?? false;
  const onScreen = useInView(stageRef, { margin: '200px 0px' });
  const { tiltX, tiltY, onPointerMove, onPointerLeave } = useTabletTilt(!reduceMotion && onScreen);

  return (
    <div
      ref={stageRef}
      className="tablet-stage md:h-[80rem] flex items-center justify-center relative p-2 md:p-20"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <div className="pt-10 pb-16 md:py-40 w-full relative" style={{ perspective: '1000px' }}>
        <div className="tablet-scroll-rise max-w-5xl mx-auto text-center">{titleComponent}</div>
        <motion.div className="tablet-anchor" style={{ rotateX: tiltX, rotateY: tiltY, transformStyle: 'preserve-3d' }}>
          <TabletCard
            className="tablet-scroll-tilt -mt-12 h-[30rem] md:h-[40rem]"
            style={{ willChange: onScreen ? 'transform' : 'auto' }}
          >
            {children}
          </TabletCard>
        </motion.div>
      </div>
    </div>
  );
};
