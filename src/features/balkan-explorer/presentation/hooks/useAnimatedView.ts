import { useEffect } from 'react';
import { animate, useMotionTemplate, useMotionValue } from 'framer-motion';
import type { ViewBox } from '../../domain/mapProjection';

const SPRING = { type: 'spring', stiffness: 140, damping: 24, mass: 0.9 } as const;

/**
 * The map's camera: four motion values that spring to the target view. The SVG
 * reads them as its `viewBox`, the markers read them to stay on their place,
 * and neither re-renders React while it moves. With reduced motion the camera
 * jumps.
 */
export function useAnimatedView(target: ViewBox, reduceMotion: boolean) {
  const x = useMotionValue(target.x);
  const y = useMotionValue(target.y);
  const w = useMotionValue(target.w);
  const h = useMotionValue(target.h);
  const viewBox = useMotionTemplate`${x} ${y} ${w} ${h}`;

  useEffect(() => {
    const options = reduceMotion ? { duration: 0 } : SPRING;
    const runs = [animate(x, target.x, options), animate(y, target.y, options), animate(w, target.w, options), animate(h, target.h, options)];
    return () => runs.forEach((run) => run.stop());
  }, [target.x, target.y, target.w, target.h, reduceMotion, x, y, w, h]);

  return { x, y, w, h, viewBox };
}

export type AnimatedView = ReturnType<typeof useAnimatedView>;
