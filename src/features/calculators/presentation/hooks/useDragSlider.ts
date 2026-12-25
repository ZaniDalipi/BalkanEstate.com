import { useCallback, useMemo, useRef, useState } from 'react';
import type React from 'react';
import { fallbackOffset, keyTarget, percentOf, quantize, ratioAtX, thumbCentrePx } from '../../domain/sliderMath';
import type { SliderSettings, UseDragSliderOptions, UseDragSliderResult } from './drag-slider/sliderTypes';
import { POSITION_VAR, useTrackPosition } from './drag-slider/useTrackPosition';
import { useHapticTick } from './drag-slider/useHapticTick';
import { useFrameCoalescer } from './drag-slider/useFrameCoalescer';
import { usePointerRawUpdate } from './drag-slider/usePointerRawUpdate';
import { sliderTrackStyle } from './drag-slider/sliderTrackStyle';

export type { UseDragSliderOptions, UseDragSliderResult } from './drag-slider/sliderTypes';

/**
 * Pointer-driven slider behaviour for the app's custom-rendered sliders.
 *
 * The calculators used to stack a transparent `<input type="range">` on top of
 * hand-drawn track/thumb markup. That works with a mouse but feels broken on a
 * phone: iOS Safari only starts a drag when the touch lands on the (invisible)
 * native thumb, so tapping the track does nothing, and the value only moves
 * once the finger crosses a whole native step — the "jumpy" feel.
 *
 * This hook drives the value from raw pointer coordinates instead:
 *   - press anywhere on the track and the thumb jumps under the finger,
 *   - a press that lands *on* the thumb grabs it instead, so the value never
 *     leaps out from under a fingertip that was a few px off centre — the
 *     difference between "usable" and "feels native" for fine adjustments,
 *   - moves are captured (`setPointerCapture`), so the drag keeps tracking even
 *     when the finger strays off the track (above it, below it, past its end),
 *   - updates are coalesced into one `requestAnimationFrame` per frame, so a
 *     120 Hz touch stream can't outrun React's render,
 *   - the thumb's position is published as a CSS variable written straight to
 *     the DOM in that frame, so what the finger sees never waits on React: a
 *     slow re-render further up (a recalculating results panel, say) can no
 *     longer make the thumb stutter behind the finger,
 *   - where the browser offers `pointerrawupdate` the drag reads that instead,
 *     which delivers positions ahead of `pointermove` and shaves a frame of
 *     latency off the gesture,
 *   - a short haptic tick fires on each value change, the way a native picker
 *     does, on devices that support the Vibration API,
 *   - the geometry accounts for the thumb's width, so the value under the
 *     finger matches the thumb's centre at both ends of the track.
 *
 * The element the props are spread on becomes the slider itself (`role="slider"`
 * with full keyboard support), so no hidden input is needed for accessibility.
 */
export function useDragSlider({
  value,
  min,
  max,
  step = 1,
  onChange,
  onDragStart,
  onDragEnd,
  disabled = false,
  thumbSize = 0,
  grabSlop = 14,
  haptics = true,
  valueText,
  'aria-label': ariaLabel,
}: UseDragSliderOptions): UseDragSliderResult {
  const [isDragging, setIsDragging] = useState(false);
  const activePointer = useRef<number | null>(null);
  /**
   * Distance between the finger and the thumb centre when the drag started.
   * Non-zero only when the press landed on the thumb: subtracting it keeps the
   * thumb exactly where it was grabbed instead of snapping it under the finger.
   */
  const grabDelta = useRef(0);
  /** Last value this hook emitted, so an unchanged value costs no render. */
  const lastEmitted = useRef<number | null>(null);

  // Keep the callbacks in refs so the pointer handlers stay referentially
  // stable across renders (they run on every pointermove).
  const latest = useRef<SliderSettings>({ value, min, max, step, onChange, onDragStart, onDragEnd, thumbSize, grabSlop, haptics, disabled });
  latest.current = { value, min, max, step, onChange, onDragStart, onDragEnd, thumbSize, grabSlop, haptics, disabled };

  const percent = percentOf(value, min, max);
  const offset = `var(${POSITION_VAR}, ${fallbackOffset(percent, thumbSize)})`;

  const { trackRef, writeVisual, ratioOf } = useTrackPosition(latest, activePointer, percent, thumbSize);
  const buzz = useHapticTick(latest);

  /** Map a viewport x coordinate onto the value range and emit it. */
  const commitX = useCallback((clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const { min: lo, max: hi, step: gap, thumbSize: thumb, onChange: emit } = latest.current;
    const clamped = ratioAtX(clientX, grabDelta.current, rect.left, rect.width, thumb);
    const next = quantize(lo + clamped * (hi - lo), lo, hi, gap);
    if (!Number.isFinite(next)) return;
    // Move the thumb first, every frame, whether or not the value changed:
    // this is the part the finger is watching. Mid-drag it follows the finger
    // itself rather than the step grid — a 30-stop slider is ~11px per step, and
    // hopping between those stops is exactly what reads as "not smooth". The
    // readout still snaps, and the thumb settles onto its stop on release.
    writeVisual(activePointer.current !== null ? clamped : ratioOf(next));
    if (next === lastEmitted.current) return;
    lastEmitted.current = next;
    if (activePointer.current !== null) buzz();
    emit(next);
  }, [buzz, ratioOf, trackRef, writeVisual]);

  const { schedule: scheduleX, takePending } = useFrameCoalescer(commitX);

  const endDrag = useCallback(() => {
    if (activePointer.current === null) return;
    // Flush the last coalesced position so the value matches where the finger
    // was lifted rather than the previous frame. Clearing the pointer first
    // makes that flush settle the thumb onto its step instead of leaving it
    // wherever the finger happened to stop.
    const x = takePending();
    activePointer.current = null;
    if (x !== null) commitX(x);
    grabDelta.current = 0;
    const settled = lastEmitted.current ?? latest.current.value;
    if (Number.isFinite(settled)) writeVisual(ratioOf(settled));
    setIsDragging(false);
    latest.current.onDragEnd?.();
  }, [commitX, ratioOf, takePending, writeVisual]);

  const onPointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (latest.current.disabled || e.button > 0) return;
    // Claim the gesture: stops the page from scrolling under the drag and stops
    // the browser from starting a text selection.
    e.preventDefault();
    activePointer.current = e.pointerId;
    // The external value may have been changed by something other than this
    // hook (mode toggle, typed input) since the last drag, so re-seed the
    // "already emitted" guard before comparing against it.
    lastEmitted.current = Number.isFinite(latest.current.value) ? latest.current.value : null;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* capture is best-effort; the drag still works without it */
    }
    e.currentTarget.focus({ preventScroll: true });
    setIsDragging(true);
    latest.current.onDragStart?.();

    // Press on (or near) the thumb → grab it and drag relatively. Press
    // elsewhere → jump the value to the finger, then track it.
    const rect = e.currentTarget.getBoundingClientRect();
    const { thumbSize: thumb, grabSlop: slop, value: current } = latest.current;
    const centre = rect.left + thumbCentrePx(ratioOf(current), rect.width, thumb);
    const reach = thumb / 2 + slop;
    const distance = e.clientX - centre;
    if (Math.abs(distance) <= reach) {
      grabDelta.current = distance;
      return; // value unchanged: the thumb stays put under the finger
    }
    grabDelta.current = 0;
    commitX(e.clientX);
  }, [commitX, ratioOf]);

  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointer.current !== e.pointerId) return;
    e.preventDefault();
    scheduleX(e.clientX);
  }, [scheduleX]);

  const onPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointer.current !== e.pointerId) return;
    endDrag();
  }, [endDrag]);

  // A long press on the track is a drag, not a request for the iOS callout or
  // the desktop context menu.
  const onContextMenu = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (activePointer.current !== null) e.preventDefault();
  }, []);

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLDivElement>) => {
    const { min: lo, max: hi, step: gap, onChange: emit } = latest.current;
    if (latest.current.disabled) return;
    const next = keyTarget(e.key, value, lo, hi, gap);
    if (next === null) return;
    e.preventDefault();
    latest.current.onDragStart?.();
    const snapped = quantize(next, lo, hi, gap);
    lastEmitted.current = snapped;
    emit(snapped);
    latest.current.onDragEnd?.();
  }, [value]);

  const onBlur = useCallback(() => endDrag(), [endDrag]);

  usePointerRawUpdate(trackRef, isDragging, activePointer, scheduleX);

  const trackProps = useMemo(() => ({
    ref: trackRef,
    role: 'slider' as const,
    tabIndex: disabled ? -1 : 0,
    'aria-valuemin': min,
    'aria-valuemax': max,
    'aria-valuenow': Number.isFinite(value) ? value : min,
    'aria-valuetext': valueText,
    'aria-label': ariaLabel,
    'aria-disabled': disabled || undefined,
    'aria-orientation': 'horizontal' as const,
    style: sliderTrackStyle(disabled),
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel: onPointerUp,
    onLostPointerCapture: endDrag,
    onContextMenu,
    onKeyDown,
    onBlur,
  }), [trackRef, disabled, min, max, value, valueText, ariaLabel, onPointerDown, onPointerMove, onPointerUp, endDrag, onContextMenu, onKeyDown, onBlur]);

  return { percent, isDragging, offset, positionVar: POSITION_VAR, trackProps };
}

export default useDragSlider;
