import { useCallback, useEffect, useRef, useState } from 'react';
import { animate, useReducedMotion, type MotionValue } from 'framer-motion';
import { loadPanorama, panoramaSources } from '../../data/panoramaPictures';
import type { Look } from '../../domain/sphere';
import type { TourRoom } from '../../domain/tourRooms';
import { enterRoom } from '../../domain/walking';
import { createPanoramaRenderer, type PanoramaRenderer } from '../webgl/panoramaRenderer';

/** `flat`: this browser can't draw it (no WebGL), so the picture is shown unrolled. */
export type PanoramaState = 'loading' | 'ready' | 'failed' | 'flat';

/** More device pixels than this cost battery and show nothing more. */
const MAX_PIXEL_RATIO = 2;

/**
 * Shows `room` on the canvas, seen the way `look` says. A room appears with a
 * quick small picture, fading in over the one before, and turns sharp when
 * the full one has arrived. The room being left stays on screen meanwhile.
 */
export function usePanorama(canvasRef: React.RefObject<HTMLCanvasElement>, room: TourRoom, look: MotionValue<Look>, size: { width: number; height: number }) {
  const reduced = !!useReducedMotion();
  const renderer = useRef<PanoramaRenderer | null>(null);
  const frame = useRef(0);
  const fade = useRef<{ stop: () => void } | null>(null);
  const shown = useRef<TourRoom | undefined>(undefined);
  const [state, setState] = useState<PanoramaState>('loading');
  /** The room on screen: still the one being left while the next one loads. */
  const [shownId, setShownId] = useState<string>();
  const [attempt, setAttempt] = useState(0);

  const redraw = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => renderer.current?.draw(look.get()));
  }, [look]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    renderer.current = createPanoramaRenderer(canvas);
    if (!renderer.current) {
      setState('flat');
      return undefined;
    }
    const lost = (e: Event) => {
      e.preventDefault();
      setState('flat');
    };
    canvas.addEventListener('webglcontextlost', lost);
    const unsubscribe = look.on('change', redraw);
    return () => {
      canvas.removeEventListener('webglcontextlost', lost);
      unsubscribe();
      cancelAnimationFrame(frame.current);
      fade.current?.stop();
      renderer.current?.dispose();
      renderer.current = null;
      shown.current = undefined;
    };
  }, [canvasRef, look, redraw]);

  useEffect(() => {
    if (!size.width || !size.height) return;
    renderer.current?.resize(size.width, size.height, Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio || 1));
    renderer.current?.draw(look.get());
  }, [size.width, size.height, look]);

  useEffect(() => {
    if (!renderer.current) return undefined;
    let gone = false;
    setState((s) => (s === 'flat' ? s : 'loading'));
    const { quick, sharp } = panoramaSources(room.url);

    const enter = (picture: HTMLImageElement) => {
      const r = renderer.current;
      if (gone || !r) return;
      const entrance = enterRoom(look.get(), shown.current, room);
      r.enter(picture, entrance.center, entrance.shift);
      shown.current = room;
      look.set({ ...look.get(), heading: entrance.heading });
      fade.current?.stop();
      fade.current = animate(0, 1, {
        duration: reduced ? 0 : 0.7,
        onUpdate: (share) => {
          r.mix(share);
          redraw();
        },
        onComplete: () => {
          r.mix(1);
          redraw();
        },
      });
      setShownId(room.id);
      setState('ready');
    };

    const load = async () => {
      const first = await loadPanorama(quick).catch(() => null);
      if (gone) return;
      let visible = false;
      try {
        if (first) {
          enter(first);
          visible = true;
        }
        const full = await loadPanorama(sharp);
        if (gone) return;
        if (visible) {
          renderer.current?.sharpen(full);
          redraw();
        } else enter(full);
      } catch {
        // With the quick picture on screen the room can be seen, only less sharp.
        if (!gone && !visible) setState('failed');
      }
    };
    void load();
    return () => {
      gone = true;
    };
    // `room` is stable per id; a change of its place while it is open would not matter to visitors.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.id, attempt, look, redraw, reduced]);

  return { state, shownId, retry: useCallback(() => setAttempt((n) => n + 1), []) };
}
