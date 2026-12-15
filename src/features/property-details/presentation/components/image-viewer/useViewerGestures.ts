import { useCallback, useRef } from 'react';
import { MAX_ZOOM, MIN_ZOOM, type ZoomPan } from './useZoomPan';

const SWIPE_THRESHOLD = 50;
const DOUBLE_TAP_MS = 300;

interface Options {
  zoomPan: ZoomPan;
  annotateMode: boolean;
  goNext: () => void;
  goPrev: () => void;
  onClose: () => void;
}

/**
 * Touch, wheel and mouse gestures on the photo: pinch and wheel zoom, drag to pan,
 * double-tap to zoom, swipe between photos and swipe down to close.
 */
export function useViewerGestures({ zoomPan, annotateMode, goNext, goPrev, onClose }: Options) {
  const { zoomRef, panXRef, panYRef, setZoom, setPanX, setPanY, clampPan } = zoomPan;
  // Touch tracking (never causes re-renders)
  const touchStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const lastTapRef = useRef(0);
  const pinchStartDist = useRef(0);
  const pinchStartZoom = useRef(1);
  const panOriginRef = useRef<{ x: number; y: number } | null>(null);
  // Mouse drag tracking
  const isMouseDraggingRef = useRef(false);
  const mouseDragOriginRef = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDist.current = Math.sqrt(dx * dx + dy * dy);
      pinchStartZoom.current = zoomRef.current;
    } else if (e.touches.length === 1) {
      const { clientX: x, clientY: y } = e.touches[0];
      touchStartRef.current = { x, y, time: Date.now() };
      if (zoomRef.current > 1) panOriginRef.current = { x: x - panXRef.current, y: y - panYRef.current };
    }
  }, [zoomRef, panXRef, panYRef]);

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDist.current > 0) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.sqrt(dx * dx + dy * dy);
      setZoom(Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, pinchStartZoom.current * (dist / pinchStartDist.current))));
      try { e.preventDefault(); } catch { /* passive listener, ignored */ }
    } else if (e.touches.length === 1 && zoomRef.current > 1 && panOriginRef.current) {
      const { clientX: x, clientY: y } = e.touches[0];
      const c = clampPan(x - panOriginRef.current.x, y - panOriginRef.current.y, zoomRef.current);
      setPanX(c.x); setPanY(c.y);
      try { e.preventDefault(); } catch { /* passive listener, ignored */ }
    }
  }, [clampPan, zoomRef, setZoom, setPanX, setPanY]);

  const onTouchEnd = useCallback((e: React.TouchEvent) => {
    const start = touchStartRef.current;
    pinchStartDist.current = 0; panOriginRef.current = null;
    if (!start || zoomRef.current > 1) { touchStartRef.current = null; return; }
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x, dy = t.clientY - start.y;
    const quick = Date.now() - start.time < 300;
    const still = Math.abs(dx) < 10 && Math.abs(dy) < 10;
    if (still && quick) {
      const now = Date.now();
      if (now - lastTapRef.current < DOUBLE_TAP_MS) { setZoom(2); lastTapRef.current = 0; }
      else lastTapRef.current = now;
    } else if (Math.abs(dx) > Math.abs(dy)) {
      if (dx < -SWIPE_THRESHOLD) goNext();
      else if (dx > SWIPE_THRESHOLD) goPrev();
    } else if (dy > SWIPE_THRESHOLD) onClose();
    touchStartRef.current = null;
  }, [goNext, goPrev, onClose, zoomRef, setZoom]);

  const onWheel = useCallback((e: React.WheelEvent) => {
    try { e.preventDefault(); } catch { /* passive listener, ignored */ }
    const newZ = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoomRef.current * (e.deltaY < 0 ? 1.15 : 0.87)));
    setZoom(newZ);
    if (newZ === 1) { setPanX(0); setPanY(0); }
  }, [zoomRef, setZoom, setPanX, setPanY]);

  const onMouseDown = useCallback((e: React.MouseEvent) => {
    if (annotateMode || zoomRef.current <= 1) return;
    isMouseDraggingRef.current = true;
    mouseDragOriginRef.current = { x: e.clientX - panXRef.current, y: e.clientY - panYRef.current };
  }, [annotateMode, zoomRef, panXRef, panYRef]);

  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isMouseDraggingRef.current || !mouseDragOriginRef.current) return;
    const c = clampPan(e.clientX - mouseDragOriginRef.current.x, e.clientY - mouseDragOriginRef.current.y, zoomRef.current);
    setPanX(c.x); setPanY(c.y);
  }, [clampPan, zoomRef, setPanX, setPanY]);

  const onMouseUp = useCallback(() => {
    isMouseDraggingRef.current = false;
    mouseDragOriginRef.current = null;
  }, []);

  /** True while a pinch or a mouse drag is under way (no transform transition then). */
  const isPinching = () => pinchStartDist.current > 0;
  const isDragging = () => isMouseDraggingRef.current;

  return { onTouchStart, onTouchMove, onTouchEnd, onWheel, onMouseDown, onMouseMove, onMouseUp, isPinching, isDragging };
}

export type ViewerGestures = ReturnType<typeof useViewerGestures>;
