import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { followPivot } from '../../../domain/panZoomMath';
import { useRafWriter } from './useRafWriter';

export const MINI_MAX_ZOOM = 4;
const ZOOM_EASE = '0.35s cubic-bezier(0.22, 1, 0.36, 1)';

export interface MiniView { z: number; x: number; y: number }

interface Options {
  boxRef: React.RefObject<HTMLDivElement>;
  contentRef: React.RefObject<HTMLDivElement>;
  /** The on-screen photo's spot on this floor, if any. */
  active?: { x: number; y: number };
  /** The plan's aspect ratio (the card is re-measured when it changes). */
  ratio: number;
}

/**
 * The mini map's zoom and pan. Like the big viewer, the view lives in a ref and is
 * written to the DOM once per frame; React state only drives the slider.
 */
export function useMiniMapView({ boxRef, contentRef, active, ratio }: Options) {
  const [zoom, setZoomState] = useState(1);
  const viewRef = useRef<MiniView>({ z: 1, x: 0, y: 0 });
  const animateRef = useRef(false);

  const write = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;
    const { z, x, y } = viewRef.current;
    el.style.transition = animateRef.current ? `transform ${ZOOM_EASE}` : 'none';
    el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${z})`;
    // Squares keep their screen size (and glide in step with the plan).
    el.style.setProperty('--mini-inv', String(1 / z));
    el.style.setProperty('--mini-ease', animateRef.current ? `transform ${ZOOM_EASE}` : 'none');
  }, [contentRef]);
  const scheduleWrite = useRafWriter(write);

  /** Clamp to the card (the plan can't be dragged off it) and schedule a write. */
  const setView = useCallback((next: MiniView, animate = false) => {
    const box = boxRef.current;
    const w = box?.clientWidth ?? 0;
    const h = box?.clientHeight ?? 0;
    const z = Math.min(MINI_MAX_ZOOM, Math.max(1, next.z));
    viewRef.current = {
      z,
      x: Math.min(0, Math.max(w - w * z, next.x)),
      y: Math.min(0, Math.max(h - h * z, next.y)),
    };
    animateRef.current = animate;
    setZoomState(prev => (Math.abs(prev - z) < 0.001 ? prev : z));
    scheduleWrite();
  }, [boxRef, scheduleWrite]);

  /** Zoom so the point (px inside the card) stays put under the finger/cursor. */
  const zoomAbout = useCallback((z: number, px: number, py: number, animate = false) => {
    const v = viewRef.current;
    const nz = Math.min(MINI_MAX_ZOOM, Math.max(1, z));
    const pivot = { x: px, y: py };
    setView({ z: nz, ...followPivot(v, pivot, pivot, nz / v.z) }, animate);
  }, [setView]);

  /** Where the photo on screen sits in the card right now (or its centre). */
  const focusPoint = useCallback(() => {
    const box = boxRef.current;
    const w = box?.clientWidth ?? 0;
    const h = box?.clientHeight ?? 0;
    if (!active) return { x: w / 2, y: h / 2 };
    const v = viewRef.current;
    const sx = v.x + (active.x / 100) * w * v.z;
    const sy = v.y + (active.y / 100) * h * v.z;
    const inside = sx >= 0 && sx <= w && sy >= 0 && sy <= h;
    return inside ? { x: sx, y: sy } : { x: w / 2, y: h / 2 };
  }, [boxRef, active]);

  // A new photo: if zoomed in, glide so its square is in view.
  useEffect(() => {
    const v = viewRef.current;
    const box = boxRef.current;
    if (!active || !box || v.z <= 1.001) return;
    const w = box.clientWidth;
    const h = box.clientHeight;
    const sx = v.x + (active.x / 100) * w * v.z;
    const sy = v.y + (active.y / 100) * h * v.z;
    const margin = 24;
    if (sx >= margin && sx <= w - margin && sy >= margin && sy <= h - margin) return;
    setView({ z: v.z, x: w / 2 - (active.x / 100) * w * v.z, y: h / 2 - (active.y / 100) * h * v.z }, true);
  }, [boxRef, active, setView]);

  // The card changing size (rotation, window resize) re-clamps the view.
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(() => setView(viewRef.current));
    observer.observe(box);
    return () => observer.disconnect();
  }, [boxRef, setView, ratio]);

  return { zoom, viewRef, setView, zoomAbout, focusPoint };
}

export type MiniMapView = ReturnType<typeof useMiniMapView>;
