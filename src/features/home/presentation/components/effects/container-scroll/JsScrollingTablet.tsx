import React, { useRef, useState, useLayoutEffect } from 'react';
import { useScroll, useSpring, useTransform, useReducedMotion, useInView, motion, type MotionValue } from 'framer-motion';
import { findScrollParent } from '@/src/shared/utils/scrollParent';
import { isWebKitPage } from '@/src/shared/utils/perfMode';
import { useTabletTilt } from './useTabletTilt';
import { TabletCard } from './TabletCard';

/**
 * The desktop tablet driven by script, for browsers without scroll-linked CSS
 * animations: tilted back as it comes up, lying flat as you scroll
 * through it, and leaning toward the mouse. Kept cheap: one composited layer
 * only while on screen, no per-frame rescale on WebKit (it would redraw the
 * whole screen), and nothing moves with reduced motion.
 */
export const JsScrollingTablet: React.FC<{
  titleComponent: React.ReactNode;
  children: React.ReactNode;
  /** Phone-sized: the tablet is drawn smaller. */
  small: boolean;
}> = ({ titleComponent, children, small }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  // The page scrolls <main>, not the window: follow whichever really scrolls.
  const scroller = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    scroller.current = findScrollParent(containerRef.current) ?? document.documentElement;
  }, []);
  // Phones: the stage is barely taller than the screen, so follow the tablet
  // itself, from appearing at the bottom to its top nearing the top.
  const { scrollYProgress: rawProgress } = useScroll(
    small
      ? { target: cardRef, container: scroller, offset: ['start end', 'start 0.15'] }
      : { target: containerRef, container: scroller, offset: ['start start', 'end end'] },
  );
  // Safari hands script the scroll position in jumps while a swipe coasts: glide
  // between them there instead of copying each jump. Elsewhere follow it exactly.
  const [webKit] = useState(isWebKitPage);
  const smoothed = useSpring(rawProgress, { stiffness: 220, damping: 38, restDelta: 0.0005 });
  const scrollYProgress = webKit ? smoothed : rawProgress;

  const reduceMotion = useReducedMotion() ?? false;
  const onScreen = useInView(containerRef, { margin: '200px 0px' });

  const rotate = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [20, 0]);
  const scaleRange: [number, number] = small ? [0.7, 0.9] : [1.05, 1];
  // WebKit redraws a layer whose scale changes, so it keeps the final size.
  const scale = useTransform(scrollYProgress, [0, 1], reduceMotion || webKit ? [scaleRange[1], scaleRange[1]] : scaleRange);
  // the title rises on desktops only: on a phone it would slide away from the tablet
  const translate = useTransform(scrollYProgress, [0, 1], reduceMotion || small ? [0, 0] : [0, -100]);
  const { tiltX, tiltY, onPointerMove, onPointerLeave } = useTabletTilt(!reduceMotion && onScreen);

  return (
    <div
      className="md:h-[80rem] flex items-center justify-center relative p-2 md:p-20"
      ref={containerRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <div className="pt-10 pb-16 md:py-40 w-full relative" style={{ perspective: '1000px' }}>
        <Header translate={translate} titleComponent={titleComponent} />
        <div ref={cardRef}>
          <Card rotate={rotate} scale={scale} tiltX={tiltX} tiltY={tiltY} promote={onScreen}>
            {children}
          </Card>
        </div>
      </div>
    </div>
  );
};

const Header: React.FC<{ translate: MotionValue<number>; titleComponent: React.ReactNode }> = ({ translate, titleComponent }) => (
  <motion.div style={{ translateY: translate }} className="max-w-5xl mx-auto text-center">
    {titleComponent}
  </motion.div>
);

const Card: React.FC<{
  rotate: MotionValue<number>;
  scale: MotionValue<number>;
  tiltX: MotionValue<number>;
  tiltY: MotionValue<number>;
  /** Keep the tablet on its own GPU layer while it can move, so moving it never repaints it. */
  promote: boolean;
  children: React.ReactNode;
}> = ({ rotate, scale, tiltX, tiltY, promote, children }) => {
  const rotateX = useTransform([rotate, tiltX], ([r, t]) => (r as number) + (t as number));
  return (
    <TabletCard style={{ rotateX, rotateY: tiltY, scale, willChange: promote ? 'transform' : 'auto' }} className="-mt-12 h-[30rem] md:h-[40rem]">
      {children}
    </TabletCard>
  );
};

