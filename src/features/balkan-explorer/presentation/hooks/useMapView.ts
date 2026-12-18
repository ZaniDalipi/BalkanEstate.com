import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { animate, useMotionValue } from 'framer-motion';
import { enclosingView, layerTransform } from '../../domain/mapCamera';
import type { ViewBox } from '../../domain/mapProjection';

const SPRING = { type: 'spring', stiffness: 140, damping: 24, mass: 0.9 } as const;

const toCss = (drawn: ViewBox, live: ViewBox) => {
  const t = layerTransform(drawn, live);
  return Math.abs(t.scale - 1) < 1e-6 && Math.abs(t.tx) < 1e-4 && Math.abs(t.ty) < 1e-4 ? '' : `translate(${t.tx}%, ${t.ty}%) scale(${t.scale})`;
};

/**
 * The map's camera on screen. Redrawing thousands of dots every frame is what
 * makes a map stutter on phones, so the map is drawn for one view at a time
 * (`drawn`, React state: the SVG viewBox and the stroke scale) and moved
 * between redraws as a picture on the GPU: each map layer gets a CSS
 * transform from the drawn view to the `live` one, the view the visitor sees
 * this frame (motion values, which the markers follow too).
 *
 * - A camera flight (choosing a country, the zoom buttons, reset) draws one
 *   picture that holds both ends, springs the live view across it, and
 *   redraws sharp at the end. With reduced motion it jumps.
 * - A gesture shows each finger position with `show()`; the camera commits a
 *   view (`instant`) whenever the picture needs redrawing, and `release()`
 *   hands the live view back when the gesture ends.
 */
export function useMapView(target: ViewBox, reduceMotion: boolean, instant: boolean) {
  const [drawn, setDrawn] = useState(target);
  const x = useMotionValue(target.x);
  const y = useMotionValue(target.y);
  const w = useMotionValue(target.w);
  const h = useMotionValue(target.h);
  const held = useRef(false);
  const layers = useRef(new Set<HTMLElement | SVGElement>());
  const drawnRef = useRef(drawn);
  const flight = useRef<Array<{ stop: () => void }>>([]);

  const get = useCallback((): ViewBox => ({ x: x.get(), y: y.get(), w: w.get(), h: h.get() }), [x, y, w, h]);
  const paint = useCallback(() => {
    const css = toCss(drawnRef.current, get());
    layers.current.forEach((el) => { el.style.transform = css; });
  }, [get]);
  /** Register a layer (a ref callback): it is moved and scaled with the camera. */
  const layer = useCallback((el: HTMLElement | SVGElement | null) => {
    if (el) { layers.current.add(el); el.style.transformOrigin = '0 0'; el.style.transform = toCss(drawnRef.current, get()); }
  }, [get]);

  // A new picture: re-aim the layers before the browser paints, so picture and transform always match.
  useLayoutEffect(() => {
    drawnRef.current = drawn;
    paint();
    // Layers that unmounted since: forget them.
    layers.current.forEach((el) => { if (!el.isConnected) layers.current.delete(el); });
  }, [drawn, paint]);

  // Every live move re-aims the layers at once (no React render).
  useEffect(() => {
    const offs = [x, y, w, h].map((v) => v.on('change', paint));
    return () => offs.forEach((off) => off());
  }, [x, y, w, h, paint]);

  useEffect(() => {
    if (instant || reduceMotion) {
      setDrawn(target);
      if (!held.current) { x.set(target.x); y.set(target.y); w.set(target.w); h.set(target.h); }
      return undefined;
    }
    const from = get();
    setDrawn(enclosingView(from, target, target.w / target.h));
    const runs = [animate(x, target.x, SPRING), animate(y, target.y, SPRING), animate(w, target.w, SPRING), animate(h, target.h, SPRING)];
    flight.current = runs;
    let current = true;
    void Promise.all(runs).then(() => { if (current) setDrawn(target); });
    return () => { current = false; runs.forEach((run) => run.stop()); };
  }, [target, reduceMotion, instant, x, y, w, h, get]);

  const show = useCallback((v: ViewBox) => {
    // A finger takes over mid-flight: the flight stops where it is.
    flight.current.forEach((run) => run.stop());
    flight.current = [];
    held.current = true;
    x.set(v.x); y.set(v.y); w.set(v.w); h.set(v.h);
  }, [x, y, w, h]);
  const release = useCallback(() => { held.current = false; }, []);

  return useMemo(() => ({ drawn, live: { x, y, w, h }, get, layer, show, release }), [drawn, x, y, w, h, get, layer, show, release]);
}

export type MapView = ReturnType<typeof useMapView>;
