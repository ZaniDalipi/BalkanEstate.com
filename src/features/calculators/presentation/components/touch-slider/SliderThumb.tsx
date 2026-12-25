import React from 'react';
import type { SliderTone } from './sliderTone';
import { SETTLE } from './touchSliderSizes';

/** The thumb: a white disc carrying the verdict colour, enlarged while lit. */
export const SliderThumb: React.FC<{
  pos: string;
  thumbSize: number;
  isDragging: boolean;
  lit: boolean;
  follow: string;
  reducedMotion: boolean;
  tone: SliderTone;
  icon?: React.ReactNode;
}> = ({ pos, thumbSize, isDragging, lit, follow, reducedMotion, tone, icon }) => (
  <div
    className="absolute top-1/2 pointer-events-none z-10"
    style={{
      left: pos,
      transform: `translate3d(-50%, -50%, 0) scale(${isDragging ? 1.15 : lit ? 1.08 : 1})`,
      willChange: lit ? 'left, transform' : undefined,
      transition: `${follow}, transform 180ms ${SETTLE}`,
    }}
  >
    <div
      className="relative rounded-full bg-white flex items-center justify-center"
      style={{
        width: thumbSize,
        height: thumbSize,
        // Pressed state is a ring, not a cloud: it shows the enlarged
        // target without smearing colour over the track.
        boxShadow: lit
          ? `0 0 0 ${isDragging ? 9 : 6}px ${tone.glow}, 0 3px 10px rgba(0,0,0,0.18)`
          : '0 2px 8px rgba(0,0,0,0.18)',
        transition: reducedMotion ? 'none' : 'box-shadow 200ms ease-out',
      }}
    >
      {/* Inner disc carries the verdict colour. */}
      <div
        className="absolute inset-[3px] rounded-full"
        style={{
          background: `linear-gradient(145deg, ${tone.accent}, ${tone.accent}CC)`,
          transition: 'background 200ms linear',
        }}
      />
      {icon && <span className="relative leading-none text-white drop-shadow-sm">{icon}</span>}
      {/* Shine */}
      <div className="absolute top-[3px] left-[6px] w-2 h-2 bg-white/45 rounded-full blur-[2px]" />
    </div>
  </div>
);
