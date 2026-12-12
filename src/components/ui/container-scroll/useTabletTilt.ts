import { useCallback } from 'react';
import { useMotionValue, useSpring, type MotionValue } from 'framer-motion';
import { tiltFromPointer } from './tiltFromPointer';

const SPRING = { stiffness: 100, damping: 30 };

/**
 * The tablet leaning toward a mouse pointer. Off for touch and reduced motion:
 * the handlers then do nothing, so no spring ever runs.
 */
export const useTabletTilt = (enabled: boolean): {
  tiltX: MotionValue<number>;
  tiltY: MotionValue<number>;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerLeave: () => void;
} => {
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const tiltX = useSpring(targetX, SPRING);
  const tiltY = useSpring(targetY, SPRING);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!enabled || e.pointerType !== 'mouse') return;
    const { rotateX, rotateY } = tiltFromPointer(e.clientX, e.clientY, window.innerWidth, window.innerHeight);
    targetX.set(rotateX);
    targetY.set(rotateY);
  }, [enabled, targetX, targetY]);

  const onPointerLeave = useCallback(() => {
    targetX.set(0);
    targetY.set(0);
  }, [targetX, targetY]);

  return { tiltX, tiltY, onPointerMove, onPointerLeave };
};
