import React, { useRef, useState, useEffect, useLayoutEffect } from 'react';
import { useScroll, useTransform, useReducedMotion, useInView, motion, type MotionValue } from 'framer-motion';
import { findScrollParent } from '@/src/shared/utils/scrollParent';
import { isWebKitPage } from '@/src/utils/perfMode';
import { useTabletTilt } from './container-scroll/useTabletTilt';
import { TabletCard } from './container-scroll/TabletCard';
import { StillTablet } from './container-scroll/StillTablet';

/** Phones and touch screens; follows a media query, not every resize event. */
const STILL_QUERY = '(max-width: 768px), (pointer: coarse)';
const useStillTablet = (): boolean => {
  const [small, setSmall] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(STILL_QUERY).matches === true);
  useEffect(() => {
    const mq = window.matchMedia(STILL_QUERY);
    const update = () => setSmall(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return small;
};

/** The showcase tablet: moving with the scroll and the mouse on a desktop, still on phones and touch screens. */
export const ContainerScroll: React.FC<{ titleComponent: React.ReactNode; children: React.ReactNode }> = (props) =>
  useStillTablet() ? <StillTablet {...props} /> : <ScrollingTablet {...props} />;

/**
 * The desktop tablet: tilted back as it comes up, lying flat as you scroll
 * through it, and leaning toward the mouse. Kept cheap: one composited layer
 * only while on screen, no per-frame rescale on WebKit (it would redraw the
 * whole screen), and nothing moves with reduced motion.
 */
const ScrollingTablet: React.FC<{
  titleComponent: React.ReactNode;
  children: React.ReactNode;
}> = ({ titleComponent, children }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  // The page scrolls <main>, not the window: follow whichever really scrolls.
  const scroller = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    scroller.current = findScrollParent(containerRef.current) ?? document.documentElement;
  }, []);
  const { scrollYProgress } = useScroll({ target: containerRef, container: scroller, offset: ['start start', 'end end'] });

  const reduceMotion = useReducedMotion() ?? false;
  const onScreen = useInView(containerRef, { margin: '200px 0px' });
  const [staticScale] = useState(isWebKitPage);

  const rotate = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [20, 0]);
  const scaleRange: [number, number] = [1.05, 1];
  const scale = useTransform(scrollYProgress, [0, 1], reduceMotion || staticScale ? [scaleRange[1], scaleRange[1]] : scaleRange);
  const translate = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [0, -100]);
  const { tiltX, tiltY, onPointerMove, onPointerLeave } = useTabletTilt(!reduceMotion && onScreen);

  return (
    <div
      className="h-[60rem] md:h-[80rem] flex items-center justify-center relative p-2 md:p-20"
      ref={containerRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <div className="py-10 md:py-40 w-full relative" style={{ perspective: '1000px' }}>
        <Header translate={translate} titleComponent={titleComponent} />
        <Card rotate={rotate} scale={scale} tiltX={tiltX} tiltY={tiltY} promote={onScreen}>
          {children}
        </Card>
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

export default ContainerScroll;
