import { useEffect } from 'react';
import { animate, useMotionTemplate, useMotionValue } from 'framer-motion';
import type { ViewBox } from '../../domain/mapProjection';

const SPRING = { type: 'spring', stiffness: 140, damping: 24, mass: 0.9 } as const;

/**
 * The map's camera: four motion values that spring to the target view. The SVG
 * reads them as its `viewBox`, the markers read them to stay on their place,
 * and neither re-renders React while it moves. With reduced motion the camera
 * jumps, and while the visitor drags or pinches it follows them exactly.
 */
export function useAnimatedView(target: ViewBox, reduceMotion: boolean, instant = false) {
  const x = useMotionValue(target.x);
  const y = useMotionValue(target.y);
  const w = useMotionValue(target.w);
  const h = useMotionValue(target.h);
  const viewBox = useMotionTemplate`${x} ${y} ${w} ${h}`;

  useEffect(() => {
    if (instant) {
      // Under a finger or cursor: follow it exactly, no spring.
      x.set(target.x); y.set(target.y); w.set(target.w); h.set(target.h);
      return undefined;
    }
    const options = reduceMotion ? { duration: 0 } : SPRING;
    const runs = [animate(x, target.x, options), animate(y, target.y, options), animate(w, target.w, options), animate(h, target.h, options)];
    return () => runs.forEach((run) => run.stop());
  }, [target.x, target.y, target.w, target.h, reduceMotion, instant, x, y, w, h]);

  return { x, y, w, h, viewBox };
}

export type AnimatedView = ReturnType<typeof useAnimatedView>;
