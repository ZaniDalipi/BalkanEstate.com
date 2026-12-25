import React, { useRef } from 'react';
import { useDragSlider } from '@/src/features/calculators/presentation/hooks/useDragSlider';
import { useCoarsePointer, useReducedMotion } from '@/src/shared/hooks/useMediaQuery';
import type { SliderTick, SliderTone } from './touch-slider/sliderTone';
import { ROW_COARSE, ROW_FINE, SETTLE, THUMB_COARSE, THUMB_FINE } from './touch-slider/touchSliderSizes';
import { useSliderLinger } from './touch-slider/useSliderLinger';
import { useFocusModality } from './touch-slider/useFocusModality';
import { SliderBubble } from './touch-slider/SliderBubble';
import { SliderBar } from './touch-slider/SliderBar';
import { SliderThumb } from './touch-slider/SliderThumb';

export { RISK_RAMP, TONE_BAD, TONE_WARN, TONE_GOOD } from './touch-slider/sliderTone';
export type { SliderTone, SliderTick } from './touch-slider/sliderTone';

export interface TouchSliderProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  disabled?: boolean;
  tone: SliderTone;
  /** Accessible name and spoken value. */
  ariaLabel: string;
  valueText: string;
  /** Short text shown in the bubble that follows the thumb while dragging. */
  bubbleLabel?: string;
  /** Ornament inside the thumb (emoji or icon). */
  icon?: React.ReactNode;
  ticks?: SliderTick[];
  /** Keeps the slider in its "lit" state from outside (e.g. a linked input). */
  active?: boolean;
  id?: string;
  className?: string;
}

/**
 * The calculators' slider: a full-row drag surface, a finger-sized thumb, and a
 * track whose colour states whether the current value is a good or a bad place
 * to be. Pointer behaviour (press-anywhere, grab-the-thumb, haptics, rAF
 * coalescing) lives in `useDragSlider`.
 */
const TouchSlider: React.FC<TouchSliderProps> = ({
  value,
  min,
  max,
  step = 1,
  onChange,
  onDragStart,
  onDragEnd,
  disabled = false,
  tone,
  ariaLabel,
  valueText,
  bubbleLabel,
  icon,
  ticks,
  active = false,
  id,
  className = '',
}) => {
  const coarse = useCoarsePointer();
  const reducedMotion = useReducedMotion();
  const thumbSize = coarse ? THUMB_COARSE : THUMB_FINE;
  const { lingering, handleStart, handleEnd } = useSliderLinger(onDragStart, onDragEnd);

  const { isDragging, offset, trackProps } = useDragSlider({
    value,
    min,
    max,
    step,
    onChange,
    onDragStart: handleStart,
    onDragEnd: handleEnd,
    disabled,
    thumbSize,
    'aria-label': ariaLabel,
    valueText,
  });
  const { keyboardFocus, handlePointerDownCapture, handleFocus, handleBlur } = useFocusModality(trackProps.onBlur);

  const lit = active || lingering || isDragging;
  // While the finger is down the thumb must sit exactly under it — any easing
  // there reads as lag. Easing is only for the settle after release.
  const follow = isDragging ? 'none' : `left 120ms ${SETTLE}`;

  // `offset` reads the CSS variable the hook writes on the track element each
  // frame, so the thumb, the fill and the bubble all move together without
  // waiting for a render. Its fallback (used for the first paint and for
  // prerendered HTML) is derived from the value and so changes on every step —
  // freezing it for the duration of a drag keeps these style strings identical
  // across renders, which means React writes nothing to the DOM for them.
  const restingOffset = useRef(offset);
  if (!isDragging) restingOffset.current = offset;
  const pos = isDragging ? restingOffset.current : offset;

  return (
    <div className={`relative ${className}`}>
      {/*
        * The whole row is the drag surface (pointer events, see useDragSlider):
        * press anywhere and the thumb follows the finger, and the extra height
        * means a thumb-press doesn't have to be pixel-accurate vertically.
        */}
      <div
        {...trackProps}
        id={id}
        onPointerDownCapture={handlePointerDownCapture}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className={`relative ${coarse ? ROW_COARSE : ROW_FINE} flex items-center outline-none rounded-2xl`}
        style={{
          ...trackProps.style,
          // Keep every frame of a drag inside this row: without it, moving the
          // thumb invalidates layout for the whole calculator card.
          contain: 'layout',
          boxShadow: keyboardFocus ? `0 0 0 2px #fff, 0 0 0 4px ${tone.accent}` : undefined,
        }}
      >
        {bubbleLabel && (
          <SliderBubble label={bubbleLabel} pos={pos} isDragging={isDragging} lingering={lingering} tone={tone} />
        )}

        {/* Track */}
        <SliderBar coarse={coarse} pos={pos} isDragging={isDragging} tone={tone} ticks={ticks} />

        {/* Thumb */}
        <SliderThumb
          pos={pos}
          thumbSize={thumbSize}
          isDragging={isDragging}
          lit={lit}
          follow={follow}
          reducedMotion={reducedMotion}
          tone={tone}
          icon={icon}
        />
      </div>
    </div>
  );
};

export default TouchSlider;
