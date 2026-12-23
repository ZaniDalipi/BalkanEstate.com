import type { Variants } from 'framer-motion';

/** Content rising into place as it scrolls into view. */
export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 28 } },
};
