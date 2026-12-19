import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/** Soft colour behind the glass panes; they need something to refract. Decorative only. */
export const GlassBackdrop: React.FC = () => {
  const reduce = useReducedMotion();
  const drift = (x: number, y: number, d: number) => (reduce ? undefined : { x: [0, x, 0], y: [0, y, 0], transition: { duration: d, repeat: Infinity, ease: 'easeInOut' as const } });
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 print:hidden">
    </div>
  );
};
