import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { TabletCard } from './TabletCard';

/**
 * The tablet for phones and touch screens: flat, no scroll-linked motion
 * (Safari on iOS updates scroll positions in jumps, so a tilt tied to the
 * scroll stutters). It rises in once when it comes into view, and grows to
 * fit its screen: a scroll box inside the page would catch the finger and
 * stop the page from scrolling.
 */
export const StillTablet: React.FC<{ titleComponent: React.ReactNode; children: React.ReactNode }> = ({ titleComponent, children }) => {
  const reduceMotion = useReducedMotion();
  return (
    <div className="px-3 py-12 sm:px-6 md:py-20">
      <div className="max-w-5xl mx-auto text-center">{titleComponent}</div>
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 32 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <TabletCard shadow="short" className="-mt-6 [&_.tablet-screen]:h-auto [&_.tablet-screen]:overflow-visible">{children}</TabletCard>
      </motion.div>
    </div>
  );
};
