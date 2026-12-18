import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

/** Soft colour behind the glass panes; they need something to refract. Decorative only. */
export const GlassBackdrop: React.FC = () => {
  const reduce = useReducedMotion();
  const drift = (x: number, y: number, d: number) => (reduce ? undefined : { x: [0, x, 0], y: [0, y, 0], transition: { duration: d, repeat: Infinity, ease: 'easeInOut' as const } });
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 print:hidden">
      <motion.div animate={drift(40, 30, 18)} className="absolute -left-10 top-2 h-64 w-64 rounded-full bg-sky-400/45 blur-3xl sm:-left-24 sm:h-96 sm:w-96" />
      <motion.div animate={drift(-50, 40, 22)} className="absolute -right-10 top-[30%] h-64 w-64 rounded-full bg-indigo-400/35 blur-3xl sm:-right-28 sm:h-[26rem] sm:w-[26rem]" />
      <motion.div animate={drift(30, -40, 26)} className="absolute bottom-4 left-[15%] h-56 w-56 rounded-full bg-cyan-300/50 blur-3xl sm:h-80 sm:w-80" />
    </div>
  );
};
