import React from 'react';
import type { SliderTick, SliderTone } from './sliderTone';
import { BAR_COARSE, BAR_FINE, SETTLE } from './touchSliderSizes';

/** The bar: grey groove, the coloured fill up to the thumb, ticks and a glass highlight. */
export const SliderBar: React.FC<{
  coarse: boolean;
  pos: string;
  isDragging: boolean;
  tone: SliderTone;
  ticks?: SliderTick[];
}> = ({ coarse, pos, isDragging, tone, ticks }) => (
  <div
    className={`relative w-full ${coarse ? BAR_COARSE : BAR_FINE} rounded-full bg-gradient-to-r from-neutral-200 via-neutral-100 to-neutral-200 shadow-[inset_0_1px_3px_rgba(0,0,0,0.1)] overflow-hidden pointer-events-none`}
  >
    {/* Filled part. The gradient spans the whole track and is revealed by
        a clip, so a given colour always sits at the same position — the
        hue reads as "where on the scale am I", not as decoration. */}
    <div
      className="absolute inset-0 rounded-full"
      style={{
        background: tone.ramp,
        clipPath: `inset(0 calc(100% - ${pos}) 0 0 round 9999px)`,
        transition: isDragging ? 'none' : `clip-path 120ms ${SETTLE}, background 200ms linear`,
        willChange: isDragging ? 'clip-path' : undefined,
      }}
    />

    {/* Meaningful positions on the scale (e.g. break-even). */}
    {ticks?.map((tick) => (
      <span
        key={`${tick.percent}-${tick.title}`}
        title={tick.title}
        className="absolute top-0 bottom-0 w-[2px] rounded-full bg-white/80 shadow-[0_0_0_1px_rgba(15,23,42,0.15)]"
        style={{ left: `${Math.min(100, Math.max(0, tick.percent))}%` }}
      />
    ))}

    {/* Glass highlight */}
    <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/40 to-transparent rounded-t-full pointer-events-none" />
  </div>
);
