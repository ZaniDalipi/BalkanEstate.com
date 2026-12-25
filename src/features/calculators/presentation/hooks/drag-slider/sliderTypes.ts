import type React from 'react';

/** Options for `useDragSlider`. */
export interface UseDragSliderOptions {
  value: number;
  min: number;
  max: number;
  /** Value quantum. Use a small value (or omit) for continuous dragging. */
  step?: number;
  onChange: (value: number) => void;
  /** Fired once when a drag/keyboard interaction begins. */
  onDragStart?: () => void;
  /** Fired once when the interaction ends (pointer up, cancel, or blur). */
  onDragEnd?: () => void;
  disabled?: boolean;
  /** Rendered thumb diameter in px — keeps finger, thumb centre and fill aligned. */
  thumbSize?: number;
  /**
   * Extra px on each side of the thumb where a press grabs the thumb (relative
   * drag) instead of jumping the value to the finger. Roughly "how far off the
   * thumb a fingertip may land and still be treated as grabbing it".
   */
  grabSlop?: number;
  /** Emit a short vibration on each value change during a drag. Default true. */
  haptics?: boolean;
  'aria-label'?: string;
  /** Human-readable form of the current value, for screen readers. */
  valueText?: string;
}

export interface UseDragSliderResult {
  /** Current value as 0–100 of the track, safe when the range is degenerate. */
  percent: number;
  /** True while a pointer drag is in progress. */
  isDragging: boolean;
  /**
   * CSS length for the thumb centre (also the correct width for the filled
   * portion of the track).
   *
   * Reads the `--slider-pos` variable the hook writes on the track element,
   * falling back to a value-derived `calc(40% + 2.8px)` for the first paint
   * (and for prerendered HTML, before hydration). Consumers should spread it
   * into a property that accepts a length — `left`, or inside a `calc()`.
   */
  offset: string;
  /** Name of the CSS variable carrying the live thumb position, in px. */
  positionVar: '--slider-pos';
  /** Spread onto the element that visually contains the track. */
  trackProps: {
    ref: React.RefObject<HTMLDivElement>;
    role: 'slider';
    tabIndex: number;
    'aria-valuemin': number;
    'aria-valuemax': number;
    'aria-valuenow': number;
    'aria-valuetext'?: string;
    'aria-label'?: string;
    'aria-disabled'?: boolean;
    'aria-orientation': 'horizontal';
    style: React.CSSProperties;
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
    onPointerCancel: (e: React.PointerEvent<HTMLDivElement>) => void;
    onLostPointerCapture: () => void;
    onContextMenu: (e: React.MouseEvent<HTMLDivElement>) => void;
    onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => void;
    onBlur: () => void;
  };
}

/** The options the drag handlers read at the time they run (kept in a ref). */
export interface SliderSettings {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
  thumbSize: number;
  grabSlop: number;
  haptics: boolean;
  disabled: boolean;
}
