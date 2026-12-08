import React from 'react';

/** The iPadOS status bar: the clock on the left, Wi-Fi and battery on the right. Decorative. */
export const TabletStatusBar: React.FC = () => (
  <div aria-hidden="true" className="flex h-6 flex-shrink-0 items-center justify-between bg-white px-5 text-[11px] font-semibold text-slate-900">
    <span>9:41</span>
    <span className="flex items-center gap-1.5">
      <svg viewBox="0 0 16 12" className="h-2.5 w-3.5" fill="currentColor">
        <path d="M8 2.2c2.3 0 4.4.9 6 2.4l1.2-1.3A10.4 10.4 0 0 0 8 .5 10.4 10.4 0 0 0 .8 3.3L2 4.6a8.6 8.6 0 0 1 6-2.4Zm0 3.5c1.4 0 2.6.5 3.6 1.4l1.2-1.3A7 7 0 0 0 8 4a7 7 0 0 0-4.8 1.8l1.2 1.3c1-.9 2.2-1.4 3.6-1.4Zm0 3.4c.5 0 1 .2 1.3.5L8 11 6.7 9.6c.3-.3.8-.5 1.3-.5Z" />
      </svg>
      <span>100%</span>
      <span className="relative flex h-[11px] w-[22px] items-center rounded-[3px] border border-slate-900/40 p-[1.5px]">
        <span className="h-full w-full rounded-[1.5px] bg-slate-900" />
        <span className="absolute -right-[3px] top-1/2 h-1 w-[1.5px] -translate-y-1/2 rounded-r bg-slate-900/40" />
      </span>
    </span>
  </div>
);
