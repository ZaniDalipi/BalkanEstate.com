import { useEffect, useRef } from 'react';
import { distance, followPivot, midpoint, type Point } from '../../../domain/panZoomMath';
import { MINI_MAX_ZOOM, type MiniMapView, type MiniView } from './useMiniMapView';

/** Movement (px) before a press on the plan becomes a drag rather than a tap. */
const DRAG_SLOP = 5;

/**
 * Gestures on the mini map. Zoomed in, the plan moves freely: drag (finger or mouse),
 * pinch or trackpad-pinch to zoom about the fingers, double-tap to toggle zoom. A tap
 * still reaches its photo square; the click that ends a drag does not.
 */
export function useMiniMapGestures(boxRef: React.RefObject<HTMLDivElement>, view: MiniMapView) {
  const { viewRef, setView, zoomAbout } = view;
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{ start: MiniView; mid: Point; dist: number; dragging: boolean; left: number; top: number } | null>(null);
  const suppressClick = useRef(false);
  const lastTap = useRef(0);

  const begin = () => {
    const box = boxRef.current;
    const pts = Array.from(pointers.current.values());
    if (!box || pts.length === 0) { gesture.current = null; return; }
    const r = box.getBoundingClientRect();
    const [a, b] = pts;
    gesture.current = { start: { ...viewRef.current }, mid: midpoint(a, b), dist: b ? distance(a, b) : 0, dragging: !!b, left: r.left, top: r.top };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    suppressClick.current = false;
    begin();
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (!g) return;
    const [a, b] = Array.from(pointers.current.values());
    const mid = b ? midpoint(a, b) : a;
    if (!g.dragging) {
      // Nothing to move at 1× — leave taps (and the squares) alone.
      if (viewRef.current.z <= 1.001 || distance(mid, g.mid) < DRAG_SLOP) return;
      g.dragging = true;
      // Capture only once it is a real drag, so a tap still reaches its square.
      boxRef.current?.setPointerCapture(e.pointerId);
    }
    suppressClick.current = true;
    const z = b && g.dist > 0 ? g.start.z * (distance(a, b) / g.dist) : g.start.z;
    const k = Math.min(MINI_MAX_ZOOM, Math.max(1, z)) / g.start.z;
    const from = { x: g.mid.x - g.left, y: g.mid.y - g.top };
    const to = { x: mid.x - g.left, y: mid.y - g.top };
    setView({ z: g.start.z * k, ...followPivot(g.start, from, to, k) });
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!pointers.current.delete(e.pointerId)) return;
    if (boxRef.current?.hasPointerCapture(e.pointerId)) boxRef.current.releasePointerCapture(e.pointerId);
    const wasTap = !gesture.current?.dragging && pointers.current.size === 0;
    if (pointers.current.size > 0) begin();
    else gesture.current = null;
    // Two taps (not drags or pinches) in quick succession toggle a
    // close-up at that point.
    if (!wasTap) { lastTap.current = 0; return; }
    const now = Date.now();
    if (now - lastTap.current < 300) {
      lastTap.current = 0;
      const r = boxRef.current!.getBoundingClientRect();
      if (viewRef.current.z > 1.5) setView({ z: 1, x: 0, y: 0 }, true);
      else zoomAbout(2.5, e.clientX - r.left, e.clientY - r.top, true);
    } else {
      lastTap.current = now;
    }
  };

  const onClickCapture = (e: React.MouseEvent) => {
    // The click that ends a drag must not select a square.
    if (suppressClick.current) { e.stopPropagation(); e.preventDefault(); suppressClick.current = false; }
  };

  // Trackpad pinch (ctrl + wheel) zooms about the cursor. A plain wheel is
  // left alone so it can still scroll the sidebar.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const r = box.getBoundingClientRect();
      zoomAbout(viewRef.current.z * Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) * 0.01), e.clientX - r.left, e.clientY - r.top);
    };
    box.addEventListener('wheel', onWheel, { passive: false });
    return () => box.removeEventListener('wheel', onWheel);
  }, [boxRef, viewRef, zoomAbout]);

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onClickCapture };
}
