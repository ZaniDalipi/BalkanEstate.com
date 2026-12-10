import React from 'react';
import { motion, type MotionStyle } from 'framer-motion';

/*
 * Phones: a short shadow that fades out within the section's bottom padding
 * (the section clips, so a long one ends in a hard grey line). Desktops: the
 * deep layered shadow, which has the room.
 */
const SHADOW =
  'shadow-[0_18px_36px_-14px_rgba(15,23,42,0.45),0_8px_16px_-8px_rgba(15,23,42,0.2)] ' +
  'md:shadow-[0_0_#0000004d,0_9px_20px_#0000004a,0_37px_37px_#00000042,0_84px_50px_#00000026,0_149px_60px_#0000000a,0_233px_65px_#00000003]';

/** The tablet itself: dark bezel, grey edge, the screen inside. Motion comes from `style`. */
export const TabletCard: React.FC<{
  style?: MotionStyle;
  className?: string;
  children: React.ReactNode;
}> = ({ style, className = '', children }) => (
  <motion.div
    style={style}
    className={`max-w-5xl mx-auto w-full border-4 border-[#6C6C6C] p-2 md:p-6 bg-[#222222] rounded-[30px] ${SHADOW} ${className}`}
  >
    <div className="h-full w-full overflow-hidden rounded-2xl bg-gray-100 md:p-4">{children}</div>
  </motion.div>
);
