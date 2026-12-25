import { useCallback, useLayoutEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';
import { ratioOf as ratioIn, trackPositionPx } from '../../../domain/sliderMath';
import type { SliderSettings } from './sliderTypes';

/** CSS variable the live thumb position is published on. */
export const POSITION_VAR = '--slider-pos';

/**
 * The track element and the thumb position written straight onto it.
 *
 * This is the whole reason a drag feels attached to the finger: the value
 * still travels through React (the numbers, the colour band, the results all
 * need it), but the thumb and the fill read a CSS variable that is written
 * inside the same frame the pointer moved. Whatever React does afterwards,
 * however long it takes, the thumb has already moved.
 */
export function useTrackPosition(
  latest: MutableRefObject<SliderSettings>,
  activePointer: MutableRefObject<number | null>,
  percent: number,
  thumbSize: number,
) {
  const trackRef = useRef<HTMLDivElement>(null);
  /** Track width, kept fresh by a ResizeObserver so drags never measure. */
  const trackWidth = useRef(0);

  /** Publish the thumb position (0–1 of the track) straight to the DOM. */
  const writeVisual = useCallback((ratio: number) => {
    const el = trackRef.current;
    if (!el) return;
    const width = trackWidth.current || el.getBoundingClientRect().width;
    if (!(width > 0)) return;
    el.style.setProperty(POSITION_VAR, `${trackPositionPx(ratio, width, latest.current.thumbSize)}px`);
  }, [latest]);

  /** Where a value sits on the track, 0–1. */
  const ratioOf = useCallback((v: number) => ratioIn(v, latest.current.min, latest.current.max), [latest]);

  // Measure once and then only when the layout actually changes, so no frame of
  // a drag ever pays for a forced reflow.
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => {
      trackWidth.current = el.getBoundingClientRect().width;
      if (activePointer.current === null) writeVisual(ratioOf(latest.current.value));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [activePointer, latest, ratioOf, writeVisual]);

  // Keep the published position in step with values that arrive from anywhere
  // but a drag: the keyboard, a typed figure, a mode switch, a new property.
  useLayoutEffect(() => {
    if (activePointer.current !== null) return;
    writeVisual(percent / 100);
  }, [activePointer, percent, thumbSize, writeVisual]);

  return { trackRef, writeVisual, ratioOf };
}
