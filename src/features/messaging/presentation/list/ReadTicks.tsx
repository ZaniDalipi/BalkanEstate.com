import React from 'react';

/** WhatsApp-style double tick: blue once the other side has read my last message. */
export const DoubleTick: React.FC<{ read: boolean }> = ({ read }) => (
  <svg viewBox="0 0 20 11" className={`w-5 h-3 fill-none stroke-current ${read ? 'text-blue-500' : 'text-neutral-400'}`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="1.5,5.5 5.5,9.5 14.5,1.5" />
    <polyline points="6,5.5 10,9.5 19,1.5" />
  </svg>
);
