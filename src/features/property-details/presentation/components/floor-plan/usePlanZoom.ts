import { useCallback, useEffect } from 'react';
import type { PlanView } from './usePlanView';

interface Options {
  containerRef: React.RefObject<HTMLDivElement>;
  view: PlanView;
  imageDimensions: { width: number; height: number };
}

/**
 * Zooming the plan: the buttons and keys (a step about the frame centre), double tap or
 * click (fitted ↔ close-up), the wheel and trackpad, and panning a photo's camera into view.
 */
export function usePlanZoom({ containerRef, view, imageDimensions }: Options) {
  const { viewRef, fitScaleRef, zoomAt, fitToScreen, setView } = view;

  // Zoom buttons / keyboard: one step about the frame centre (or a point)
  const zoom = useCallback((direction: 'in' | 'out', clientX?: number, clientY?: number) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const pivotX = clientX !== undefined ? clientX - rect.left : rect.width / 2;
    const pivotY = clientY !== undefined ? clientY - rect.top : rect.height / 2;
    const factor = direction === 'in' ? 1.3 : 1 / 1.3;
    zoomAt(viewRef.current.scale * factor, pivotX, pivotY, viewRef.current, true);
  }, [containerRef, viewRef, zoomAt]);

  // Toggle between the fitted view and a close-up at a point
  const toggleZoomAt = useCallback((clientX: number, clientY: number) => {
    const container = containerRef.current;
    if (!container) return;
    if (viewRef.current.scale > fitScaleRef.current * 1.5) {
      fitToScreen(true);
      return;
    }
    const rect = container.getBoundingClientRect();
    zoomAt(fitScaleRef.current * 3, clientX - rect.left, clientY - rect.top, viewRef.current, true);
  }, [containerRef, viewRef, fitScaleRef, zoomAt, fitToScreen]);

  // Wheel / trackpad zoom. Registered natively as non-passive (React's
  // onWheel is passive, so preventDefault was ignored). The zoom is
  // proportional to the scroll distance, so a trackpad's burst of small
  // events zooms smoothly instead of 1.3x per event.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const onWheel = (e: WheelEvent) => {
      // Let a room's notes box scroll normally.
      if ((e.target as HTMLElement).closest?.('input, textarea, select')) return;
      e.preventDefault();
      e.stopPropagation();
      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 16;
      else if (e.deltaMode === 2) delta *= container.clientHeight;
      delta = Math.max(-120, Math.min(120, delta));
      // ctrlKey marks a trackpad pinch, whose deltas are small.
      const factor = Math.exp(-delta * (e.ctrlKey ? 0.01 : 0.002));
      const rect = container.getBoundingClientRect();
      zoomAt(viewRef.current.scale * factor, e.clientX - rect.left, e.clientY - rect.top);
    };
    container.addEventListener('wheel', onWheel, { passive: false });
    return () => container.removeEventListener('wheel', onWheel);
  }, [containerRef, viewRef, zoomAt]);

  // Pan (never zoom) so a camera sits comfortably inside the frame. A camera
  // already well inside it stays put, so stepping through nearby photos
  // doesn't make the plan swim.
  const revealSpot = useCallback((spot: { x: number; y: number }) => {
    const container = containerRef.current;
    if (!container || imageDimensions.width === 0) return;
    const v = viewRef.current;
    const cw = container.clientWidth;
    const ch = container.clientHeight;
    // The whole plan is on screen — nothing to reveal.
    if (imageDimensions.width * v.scale <= cw && imageDimensions.height * v.scale <= ch) return;
    const sx = v.x + (spot.x / 100) * imageDimensions.width * v.scale;
    const sy = v.y + (spot.y / 100) * imageDimensions.height * v.scale;
    const mx = Math.min(cw * 0.2, 120);
    const my = Math.min(ch * 0.2, 120);
    if (sx >= mx && sx <= cw - mx && sy >= my && sy <= ch - my) return;
    setView({ scale: v.scale, x: v.x + (cw / 2 - sx), y: v.y + (ch / 2 - sy) }, { animate: true, commit: true });
  }, [containerRef, viewRef, imageDimensions, setView]);

  return { zoom, toggleZoomAt, revealSpot };
}
