import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useRefreshing } from '../../shared/useRefreshing';

/**
 * A soft band of light that passes over the picture when the filters change
 * which apartments are lit, so the change reads as an update rather than a
 * silent repaint. Nothing to see with reduced motion (the repaint is enough).
 */
export const FilterSweep: React.FC<{ signature: string }> = ({ signature }) => {
  const reduced = useReducedMotion();
  const sweeping = useRefreshing(signature, 700);
  if (reduced) return null;
  return (
    <AnimatePresence>
      {sweeping && (
        <motion.span
          key={signature}
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 z-[5] w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
          initial={{ left: '-35%', opacity: 0 }}
          animate={{ left: '105%', opacity: [0, 1, 1, 0] }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
        />
      )}
    </AnimatePresence>
  );
};
