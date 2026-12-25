import React from 'react';
import type { SliderTone } from './sliderTone';
import { SETTLE } from './touchSliderSizes';

/**
 * Value bubble — rides above the thumb during the gesture, the way a native
 * slider's tooltip does, so the finger never hides the number.
 */
export const SliderBubble: React.FC<{
  label: string;
  pos: string;
  isDragging: boolean;
  lingering: boolean;
  tone: SliderTone;
}> = ({ label, pos, isDragging, lingering, tone }) => (
  <div
    aria-hidden="true"
    className="absolute bottom-full z-20 pointer-events-none"
    style={{
      left: pos,
      transform: `translate(-50%, ${isDragging || lingering ? '-4px' : '2px'}) scale(${isDragging || lingering ? 1 : 0.85})`,
      opacity: isDragging || lingering ? 1 : 0,
      transition: isDragging
        ? `opacity 120ms linear, transform 160ms ${SETTLE}`
        : `left 120ms ${SETTLE}, opacity 200ms linear, transform 200ms ${SETTLE}`,
      willChange: isDragging ? 'left, transform' : undefined,
    }}
  >
    <span
      className="block rounded-lg px-2 py-1 text-[11px] font-bold text-white whitespace-nowrap tabular-nums shadow-lg"
      style={{ backgroundColor: tone.accent, boxShadow: `0 6px 18px ${tone.glow}` }}
    >
      {label}
    </span>
    <span
      className="block w-2 h-2 mx-auto -mt-1 rotate-45 rounded-[2px]"
      style={{ backgroundColor: tone.accent }}
    />
  </div>
);
