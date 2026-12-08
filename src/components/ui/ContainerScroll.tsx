import React, { useRef, useState, useEffect, useLayoutEffect } from 'react';
import { useScroll, useTransform, useReducedMotion, useInView, motion, type MotionValue } from 'framer-motion';
import { findScrollParent } from '@/src/shared/utils/scrollParent';
import { isWebKitPage } from '@/src/utils/perfMode';
import { useTabletTilt } from './container-scroll/useTabletTilt';

const SHADOW =
  '0 0 #0000004d, 0 9px 20px #0000004a, 0 37px 37px #00000042, 0 84px 50px #00000026, 0 149px 60px #0000000a, 0 233px 65px #00000003';

/** True on phone-sized screens; follows a media query, not every resize event. */
const useIsSmallScreen = (): boolean => {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const update = () => setSmall(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return small;
};

/**
 * The showcase tablet: tilted back as it comes up, lying flat as you scroll
 * through it, and leaning toward the mouse. Kept cheap: one composited layer
 * only while on screen, no per-frame rescale on WebKit (it would redraw the
 * whole screen), and nothing moves with reduced motion.
 */
export const ContainerScroll: React.FC<{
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
  const isSmall = useIsSmallScreen();
  const onScreen = useInView(containerRef, { margin: '200px 0px' });
  const [staticScale] = useState(isWebKitPage);

  const rotate = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [20, 0]);
  const scaleRange: [number, number] = isSmall ? [0.7, 0.9] : [1.05, 1];
  const scale = useTransform(scrollYProgress, [0, 1], reduceMotion || staticScale ? [scaleRange[1], scaleRange[1]] : scaleRange);
  const translate = useTransform(scrollYProgress, [0, 1], reduceMotion ? [0, 0] : [0, -100]);
  const { tiltX, tiltY, onPointerMove, onPointerLeave } = useTabletTilt(!reduceMotion && !isSmall && onScreen);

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
    <motion.div
      style={{ rotateX, rotateY: tiltY, scale, boxShadow: SHADOW, willChange: promote ? 'transform' : 'auto' }}
      className="max-w-5xl -mt-12 mx-auto h-[30rem] md:h-[40rem] w-full border-4 border-[#6C6C6C] p-2 md:p-6 bg-[#222222] rounded-[30px]"
    >
      <div className="h-full w-full overflow-hidden rounded-2xl bg-gray-100 md:p-4">{children}</div>
    </motion.div>
  );
};

export default ContainerScroll;
