import React from 'react';
import { TabletStatusBar } from './TabletStatusBar';

interface TabletFrameProps {
  /** Upright on a phone screen, on its side (landscape) on wider screens. */
  portrait?: boolean;
  children: React.ReactNode;
}

/**
 * An iPad mini drawn around its content: a dark bezel inside an aluminium
 * edge, the front camera on the long side, the status bar on top and the home
 * bar at the bottom. The screen is solid white, so whatever lies behind the
 * device (another card of a stack) never shows through.
 */
export const TabletFrame: React.FC<TabletFrameProps> = ({ portrait = false, children }) => (
  <div
    className="relative h-full w-full rounded-[34px] bg-gradient-to-br from-slate-300 via-slate-100 to-slate-400 p-[3px] shadow-[0_30px_60px_-20px_rgba(15,23,42,0.45),0_12px_24px_-12px_rgba(15,23,42,0.3)]"
  >
    <div className={`relative h-full w-full rounded-[31px] bg-[#111214] ${portrait ? 'px-2.5 py-4' : 'px-4 py-3'}`}>
      {/* front camera, on the bezel the device is held by */}
      <span
        aria-hidden="true"
        className={`absolute block h-1.5 w-1.5 rounded-full bg-[#2a2d33] ring-1 ring-black ${portrait ? 'left-1/2 top-[6px] -translate-x-1/2' : 'left-[6px] top-1/2 -translate-y-1/2'}`}
      />
      <div className="relative flex h-full w-full flex-col overflow-hidden rounded-[20px] bg-white">
        <TabletStatusBar />
        <div className="relative flex min-h-0 flex-1">{children}</div>
        {/* home bar */}
        <span aria-hidden="true" className="pointer-events-none absolute bottom-1.5 left-1/2 z-20 block h-[4px] w-28 -translate-x-1/2 rounded-full bg-slate-900/70 mix-blend-normal" />
      </div>
    </div>
  </div>
);
