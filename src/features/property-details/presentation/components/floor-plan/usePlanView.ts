import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { clampAxis, followPivot } from '../../../domain/panZoomMath';
import { useRafWriter } from './useRafWriter';

const MAX_SCALE = 8;
// Smallest zoom, as a fraction of the fitted size.
const MIN_FIT_RATIO = 0.5;

export interface View {
  scale: number; // natural image pixels → screen pixels
  x: number;
  y: number;
}

interface Options {
  containerRef: React.RefObject<HTMLDivElement>;
  contentRef: React.RefObject<HTMLDivElement>;
  imageDimensions: { width: number; height: number };
  isLoading: boolean;
}

/**
 * The plan's pan and zoom. The view lives in a ref and is written straight to the DOM
 * once per animation frame; React state only follows the settled zoom level (for the
 * pixel rendering). Re-rendering the whole viewer on every pointer move made it laggy.
 */
export function usePlanView({ containerRef, contentRef, imageDimensions, isLoading }: Options) {
  const viewRef = useRef<View>({ scale: 1, x: 0, y: 0 });
  // Natural-pixel → on-screen scale that fits the plan in the frame. The
  // plan is laid out at this size and CSS-scaled relative to it, so the
  // browser never composites a full-resolution (often 4000px+) layer.
  const fitScaleRef = useRef(1);
  const [baseScale, setBaseScale] = useState(1);
  const [viewScale, setViewScale] = useState(1);
  const animateRef = useRef(false);
  const commitTimerRef = useRef<number | null>(null);

  const writeTransform = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;
    const v = viewRef.current;
    const base = fitScaleRef.current || 1;
    el.style.transition = animateRef.current ? 'transform 0.18s ease-out' : 'none';
    el.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.scale / base})`;
    // Pins keep a constant on-screen size.
    el.style.setProperty('--pin-scale', String(base / v.scale));
  }, [contentRef]);
  const scheduleWrite = useRafWriter(writeTransform);

  // Sync React with the settled zoom and let the browser re-raster sharply.
  const commitView = useCallback((immediate: boolean) => {
    if (commitTimerRef.current !== null) window.clearTimeout(commitTimerRef.current);
    const run = () => {
      commitTimerRef.current = null;
      setViewScale(viewRef.current.scale);
      if (contentRef.current) contentRef.current.style.willChange = 'auto';
    };
    if (immediate) run();
    else commitTimerRef.current = window.setTimeout(run, 150);
  }, [contentRef]);

  useEffect(() => () => {
    if (commitTimerRef.current !== null) window.clearTimeout(commitTimerRef.current);
  }, []);

  // Keep the plan inside the frame: a plan smaller than the frame can move
  // only within it, a larger one can't be dragged past its own edges. The
  // picture can never be flung off-screen.
  const clampView = useCallback((v: View): View => {
    const container = containerRef.current;
    const { width, height } = imageDimensions;
    if (!container || width === 0 || height === 0) return v;
    const fit = fitScaleRef.current;
    const scale = Math.min(Math.max(v.scale, fit * MIN_FIT_RATIO), Math.max(MAX_SCALE, fit));
    return { scale, x: clampAxis(v.x, width * scale, container.clientWidth), y: clampAxis(v.y, height * scale, container.clientHeight) };
  }, [containerRef, imageDimensions]);

  const setView = useCallback((next: View, opts: { animate?: boolean; commit?: boolean } = {}) => {
    viewRef.current = clampView(next);
    animateRef.current = !!opts.animate;
    if (!opts.animate && contentRef.current) contentRef.current.style.willChange = 'transform';
    scheduleWrite();
    commitView(!!opts.commit);
  }, [clampView, scheduleWrite, commitView, contentRef]);

  // Scale about a point (container coordinates) so it stays under the cursor.
  const zoomAt = useCallback((targetScale: number, pivotX: number, pivotY: number, from: View = viewRef.current, animate = false) => {
    const scale = clampView({ ...from, scale: targetScale }).scale;
    const pivot = { x: pivotX, y: pivotY };
    setView({ scale, ...followPivot(from, pivot, pivot, scale / from.scale) }, { animate });
  }, [clampView, setView]);

  // Fit image to container
  const fitToScreen = useCallback((animate = false) => {
    const container = containerRef.current;
    if (!container || imageDimensions.width === 0) return;
    const containerW = container.clientWidth;
    const containerH = container.clientHeight;
    const fitScale = Math.min(containerW / imageDimensions.width, containerH / imageDimensions.height, 1) * 0.9;
    fitScaleRef.current = fitScale;
    setBaseScale(fitScale);
    setView({
      scale: fitScale,
      x: (containerW - imageDimensions.width * fitScale) / 2,
      y: (containerH - imageDimensions.height * fitScale) / 2,
    }, { animate, commit: true });
  }, [containerRef, imageDimensions, setView]);

  const resetTransform = useCallback(() => fitToScreen(true), [fitToScreen]);

  useEffect(() => {
    if (!isLoading && imageDimensions.width > 0) fitToScreen();
  }, [isLoading, imageDimensions, fitToScreen]);

  // Refit when the frame changes size — the window, or the sidebar showing
  // and hiding as tabs change on a phone.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let last = { w: container.clientWidth, h: container.clientHeight };
    const observer = new ResizeObserver(() => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === last.w && h === last.h) return;
      last = { w, h };
      fitToScreen();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, [containerRef, fitToScreen]);

  // The laid-out size changes with baseScale; rewrite before paint so the
  // plan doesn't jump for a frame.
  useLayoutEffect(() => {
    writeTransform();
  }, [baseScale, imageDimensions, writeTransform]);

  return { viewRef, fitScaleRef, baseScale, viewScale, clampView, setView, commitView, zoomAt, fitToScreen, resetTransform };
}

export type PlanView = ReturnType<typeof usePlanView>;
