import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { clampView, panView, pictureIsStale, screenToMap, zoomView } from '../../domain/mapCamera';
import type { Point, ViewBox } from '../../domain/mapProjection';
import type { MapView } from './useMapView';
import type { MapCamera } from './useMapCamera';

/** Pixels a press may move and still count as a click. */
const DRAG_SLOP = 5;
/** While a gesture runs the map is redrawn at most this often, and only once its picture is stale. */
const REDRAW_MS = 350;
/** A wheel zoom has no end event: it ends this long after the last wheel turn. */
const WHEEL_END_MS = 160;

interface Pinch { view: ViewBox; anchor: Point; distance: number }
interface Drag { x: number; y: number; moved: boolean }

const midpoint = (a: Touch, b: Touch) => ({ x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
const distance = (a: Touch, b: Touch) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

/** Move the view so the map point `anchor` sits under screen point `at`, at width `w`. */
function placeAnchor(view: ViewBox, anchor: Point, at: { x: number; y: number }, rect: DOMRect, factor: number): ViewBox {
  if (rect.width === 0 || rect.height === 0) return view;
  const w = zoomView(view, factor).w;
  const h = w / (view.w / view.h);
  const ux = w / rect.width;
  const uy = h / rect.height;
  return clampView({ x: anchor.x - (at.x - rect.left) * ux, y: anchor.y - (at.y - rect.top) * uy, w, h });
}

/**
 * Pan and zoom by hand: two fingers pinch and pan, one finger pans once zoomed
 * in, a mouse drags, and ctrl/⌘ + wheel (a trackpad pinch) zooms at the
 * cursor. A drag never turns into a click on what it started over.
 *
 * Phones cannot redraw thousands of map dots on every finger move, so moves
 * go to the live view (the drawn map moved and scaled on the GPU), and the
 * camera commits a view (the map redraws) only when that picture has become
 * too soft or shows too much blank edge, and when the gesture ends.
 */
export function useMapGestures(frameRef: RefObject<HTMLElement>, camera: MapCamera, live: MapView) {
  // Latest camera and view, read by the listeners: they are attached once and must survive redraws mid-gesture.
  const cam = useRef(camera);
  cam.current = camera;
  const mv = useRef(live);
  mv.current = live;
  const drag = useRef<Drag | null>(null);
  const swallowClick = useRef(false);
  const session = useRef<{ view: ViewBox | null; drawn: ViewBox | null; drawnAt: number; wheelTimer: ReturnType<typeof setTimeout> | null }>(
    { view: null, drawn: null, drawnAt: 0, wheelTimer: null },
  );

  /** Where the gesture is now: its last view, or the view on screen when it starts (even mid-animation). */
  const current = useCallback(() => session.current.view ?? mv.current.get(), []);
  const move = useCallback((next: ViewBox) => {
    const s = session.current;
    if (!s.drawn) s.drawn = mv.current.drawn;
    s.view = next;
    mv.current.show(next);
    const now = performance.now();
    if (now - s.drawnAt >= REDRAW_MS && pictureIsStale(s.drawn, next)) {
      s.drawnAt = now;
      s.drawn = next;
      cam.current.moveTo(next, true);
    }
  }, []);
  const end = useCallback(() => {
    const s = session.current;
    if (s.view) cam.current.moveTo(s.view, true);
    s.view = null;
    s.drawn = null;
    s.drawnAt = 0;
    mv.current.release();
  }, []);

  useEffect(() => {
    const gesture = session.current; // one object for the hook's life
    const el = frameRef.current;
    if (!el) return undefined;
    let pinch: Pinch | null = null;
    let pan: { x: number; y: number } | null = null;
    const rect = () => el.getBoundingClientRect();
    const view = current;

    const startPinch = (t: TouchList) => {
      const r = rect();
      const mid = midpoint(t[0], t[1]);
      pinch = { view: view(), anchor: screenToMap(view(), r, mid.x, mid.y), distance: Math.max(distance(t[0], t[1]), 1) };
      pan = null;
    };
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length >= 2) { if (e.cancelable) e.preventDefault(); startPinch(e.touches); }
      else if (cam.current.zoomedIn) pan = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchMove = (e: TouchEvent) => {
      if (pinch && e.touches.length >= 2) {
        if (e.cancelable) e.preventDefault();
        const factor = distance(e.touches[0], e.touches[1]) / pinch.distance;
        move(placeAnchor(pinch.view, pinch.anchor, midpoint(e.touches[0], e.touches[1]), rect(), factor));
      } else if (pan && e.touches.length === 1) {
        if (e.cancelable) e.preventDefault();
        const t = e.touches[0];
        const r = rect();
        if (r.width === 0 || r.height === 0) return;
        const v = view();
        move(panView(v, -(t.clientX - pan.x) * (v.w / r.width), -(t.clientY - pan.y) * (v.h / r.height)));
        pan = { x: t.clientX, y: t.clientY };
      }
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length >= 2) startPinch(e.touches);
      else if (e.touches.length === 1 && (pinch || cam.current.zoomedIn)) { pinch = null; pan = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }
      else { pinch = null; pan = null; end(); }
    };
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return; // a plain wheel scrolls the page
      e.preventDefault();
      const r = rect();
      move(zoomView(view(), Math.exp(-e.deltaY * 0.01), screenToMap(view(), r, e.clientX, e.clientY)));
      const s = session.current;
      if (s.wheelTimer) clearTimeout(s.wheelTimer);
      s.wheelTimer = setTimeout(() => { s.wheelTimer = null; end(); }, WHEEL_END_MS);
    };

    el.addEventListener('touchstart', onTouchStart, { passive: false });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('touchcancel', onTouchEnd);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      const timer = gesture.wheelTimer;
      if (timer) clearTimeout(timer);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', onTouchEnd);
      el.removeEventListener('wheel', onWheel);
    };
  }, [frameRef, current, move, end]);

  // Mouse and pen drags (touch is handled above, so a tap stays a tap).
  return {
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      swallowClick.current = false;
      if (e.pointerType === 'touch' || e.button !== 0 || !cam.current.canPan) return;
      drag.current = { x: e.clientX, y: e.clientY, moved: false };
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const d = drag.current;
      if (!d) return;
      if (!d.moved) {
        if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < DRAG_SLOP) return;
        d.moved = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }
      const r = e.currentTarget.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      const v = current();
      move(panView(v, -(e.clientX - d.x) * (v.w / r.width), -(e.clientY - d.y) * (v.h / r.height)));
      d.x = e.clientX;
      d.y = e.clientY;
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      if (drag.current?.moved) {
        swallowClick.current = true;
        e.currentTarget.releasePointerCapture?.(e.pointerId);
        end();
      }
      drag.current = null;
    },
    onPointerCancel: () => { if (drag.current?.moved) end(); drag.current = null; },
    onClickCapture: (e: React.MouseEvent<HTMLElement>) => {
      if (!swallowClick.current) return;
      swallowClick.current = false;
      e.stopPropagation();
      e.preventDefault();
    },
  };
}
