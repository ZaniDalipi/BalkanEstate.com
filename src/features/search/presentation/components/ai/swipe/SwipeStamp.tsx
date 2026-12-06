import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const STAMPS = {
  right: { text: 'SAVE', rgb: '34,197,94', className: 'text-green-400 rotate-[-12deg]' },
  left: { text: 'SKIP', rgb: '239,68,68', className: 'text-red-400 rotate-[12deg]' },
} as const;

/** "SAVE" or "SKIP" over the top card while it is dragged that way. */
const SwipeStamp: React.FC<{ dir: 'left' | 'right'; shown: boolean }> = ({ dir, shown }) => {
  const s = STAMPS[dir];
  return (
    <AnimatePresence>
      {shown && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="absolute inset-0 rounded-[28px] flex items-center justify-center pointer-events-none z-20"
          style={{ background: `rgba(${s.rgb},0.08)`, border: `3px solid rgba(${s.rgb},0.5)` }}>
          <div className={`px-8 py-3 rounded-2xl font-black text-2xl ${s.className}`} style={{
            background: `rgba(${s.rgb},0.15)`,
            backdropFilter: 'blur(12px)',
            border: `2px solid rgba(${s.rgb},0.4)`,
            boxShadow: `0 0 40px rgba(${s.rgb},0.3)`,
            textShadow: `0 0 20px rgba(${s.rgb},0.5)`,
          }}>{s.text}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SwipeStamp;
