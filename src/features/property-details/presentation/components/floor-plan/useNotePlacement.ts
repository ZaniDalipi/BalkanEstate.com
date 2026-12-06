import { useCallback } from 'react';
import { pointOnPlan, type Point } from '../../../domain/panZoomMath';
import type { PlanView } from './usePlanView';

interface Options {
  containerRef: React.RefObject<HTMLDivElement>;
  view: PlanView;
  imageDimensions: { width: number; height: number };
  annotating: boolean;
  /** A label dropped at this point on the plan (percentages). */
  onPlace: (at: Point) => void;
}

/** In annotate mode, a click or tap drops a label where it lands on the plan. */
export function useNotePlacement({ containerRef, view, imageDimensions, annotating, onPlace }: Options) {
  const { viewRef } = view;
  const placeAt = useCallback((clientX: number, clientY: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const at = pointOnPlan({ x: clientX, y: clientY }, { x: rect.left, y: rect.top }, viewRef.current, imageDimensions);
    if (at) onPlace(at);
  }, [containerRef, viewRef, imageDimensions, onPlace]);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (!annotating || e.button !== 0) return;
    // Prevent browser default focus behavior — without this, the browser
    // steals focus from the annotation input on the subsequent click event,
    // triggering onBlur which removes the empty-label annotation instantly.
    e.preventDefault();
    e.stopPropagation();
    placeAt(e.clientX, e.clientY);
  }, [annotating, placeAt]);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (!annotating || e.touches.length !== 1) return;
    e.preventDefault();
    placeAt(e.touches[0].clientX, e.touches[0].clientY);
  }, [annotating, placeAt]);

  return { onMouseDown, onTouchStart };
}
