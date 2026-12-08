import React, { useRef, useState, useEffect, useCallback, useLayoutEffect } from 'react';
import { useScroll, useTransform, useMotionValue, useSpring, motion, MotionValue } from 'framer-motion';
import { findScrollParent } from '@/src/shared/utils/scrollParent';

export const ContainerScroll: React.FC<{
  titleComponent: React.ReactNode;
  children: React.ReactNode;
}> = ({ titleComponent, children }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  // The page scrolls <main>, not the window: follow whichever really scrolls,
  // or the tablet stays tilted back at its starting angle forever.
  const scroller = useRef<HTMLElement | null>(null);
  useLayoutEffect(() => {
    scroller.current = findScrollParent(containerRef.current) ?? document.documentElement;
  }, []);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    container: scroller,
    offset: ['start start', 'end end'],
  });
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth <= 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const scaleDimensions = (): [number, number] => {
    return isMobile ? [0.7, 0.9] : [1.05, 1];
  };

  // tilted back as it comes up, laying flat as you scroll through it
  const rotate = useTransform(scrollYProgress, [0, 1], [20, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], scaleDimensions());
  const translate = useTransform(scrollYProgress, [0, 1], [0, -100]);

  // Mouse-follow 3D tilt
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isMobile) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    // Normalize to -1..1
    mouseX.set((e.clientX - centerX) / (rect.width / 2));
    mouseY.set((e.clientY - centerY) / (rect.height / 2));
  }, [isMobile, mouseX, mouseY]);

  const handleMouseLeave = useCallback(() => {
    mouseX.set(0);
    mouseY.set(0);
  }, [mouseX, mouseY]);

  // Map mouse to a clear rotation (±10° sideways, ±6° up and down)
  const tiltY = useSpring(useTransform(mouseX, [-1, 1], [-10, 10]), { stiffness: 100, damping: 30 });
  const tiltX = useSpring(useTransform(mouseY, [-1, 1], [6, -6]), { stiffness: 100, damping: 30 });

  return (
    <div
      className="h-[60rem] md:h-[80rem] flex items-center justify-center relative p-2 md:p-20"
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
    >
      <div
        className="py-10 md:py-40 w-full relative"
        style={{ perspective: '1000px' }}
      >
        <Header translate={translate} titleComponent={titleComponent} />
        <Card rotate={rotate} scale={scale} tiltX={tiltX} tiltY={tiltY}>
          {children}
        </Card>
      </div>
    </div>
  );
};

const Header: React.FC<{
  translate: MotionValue<number>;
  titleComponent: React.ReactNode;
}> = ({ translate, titleComponent }) => {
  return (
    <motion.div
      style={{ translateY: translate }}
      className="max-w-5xl mx-auto text-center"
    >
      {titleComponent}
    </motion.div>
  );
};

const Card: React.FC<{
  rotate: MotionValue<number>;
  scale: MotionValue<number>;
  tiltX: MotionValue<number>;
  tiltY: MotionValue<number>;
  children: React.ReactNode;
}> = ({ rotate, scale, tiltX, tiltY, children }) => {
  // Combine scroll rotateX with mouse tiltX
  const combinedRotateX = useTransform([rotate, tiltX], ([r, t]) => (r as number) + (t as number));

  return (
    <motion.div
      style={{
        rotateX: combinedRotateX,
        rotateY: tiltY,
        scale,
        boxShadow:
          '0 0 #0000004d, 0 9px 20px #0000004a, 0 37px 37px #00000042, 0 84px 50px #00000026, 0 149px 60px #0000000a, 0 233px 65px #00000003',
      }}
      className="max-w-5xl -mt-12 mx-auto h-[30rem] md:h-[40rem] w-full border-4 border-[#6C6C6C] p-2 md:p-6 bg-[#222222] rounded-[30px] shadow-2xl"
    >
      <div className="h-full w-full overflow-hidden rounded-2xl bg-gray-100 md:p-4">{children}</div>
    </motion.div>
  );
};

export default ContainerScroll;
