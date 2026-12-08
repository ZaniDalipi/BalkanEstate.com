import React from 'react';
import { motion, type MotionStyle } from 'framer-motion';

/** Deep, layered shadow for the large desktop tablet; a short one on phones so it stays inside its section. */
const SHADOWS = {
  deep:
  '0 0 #0000004d, 0 9px 20px #0000004a, 0 37px 37px #00000042, 0 84px 50px #00000026, 0 149px 60px #0000000a, 0 233px 65px #00000003',
  short: '0 18px 36px -14px rgba(15,23,42,0.45), 0 6px 12px -6px rgba(15,23,42,0.25)',
} as const;

/** The tablet itself: dark bezel, grey edge, the screen inside. Motion comes from `style`. */
export const TabletCard: React.FC<{
  style?: MotionStyle;
  className?: string;
  shadow?: keyof typeof SHADOWS;
  children: React.ReactNode;
}> = ({ style, className = '', shadow = 'deep', children }) => (
  <motion.div
    style={{ boxShadow: SHADOWS[shadow], ...style }}
    className={`max-w-5xl mx-auto w-full border-4 border-[#6C6C6C] p-2 md:p-6 bg-[#222222] rounded-[30px] ${className}`}
  >
    <div className="h-full w-full overflow-hidden rounded-2xl bg-gray-100 md:p-4">{children}</div>
  </motion.div>
);
