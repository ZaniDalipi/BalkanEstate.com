import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';
import { useReducedMotion, type MotionValue } from 'framer-motion';
import { clampLook, degreesPerPixel, type Look } from '../../domain/sphere';

const KEY_STEP = 12;
const ZOOM_STEP = 10;
/** A flick slows down to a third of its speed in this many milliseconds. */
const GLIDE_MS = 220;
/** A finger that rested this long before it was lifted didn't flick. */
const REST_MS = 80;

const KEYS: Record<string, Partial<Look>> = {
  ArrowLeft: { heading: -KEY_STEP },
  ArrowRight: { heading: KEY_STEP },
  ArrowUp: { pitch: KEY_STEP },
  ArrowDown: { pitch: -KEY_STEP },
  '+': { fov: -ZOOM_STEP },
  '=': { fov: -ZOOM_STEP },
  '-': { fov: ZOOM_STEP },
};

const spread = (points: Array<{ x: number; y: number }>) => Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);

/**
 * Looking around: drag (a flick glides on, unless motion is reduced), pinch or
 * scroll to zoom, arrow keys and + / −. `moved` is true once the visitor has
 * looked around, so the hint can go.
 */
export function useLookControls(look: MotionValue<Look>, ref: React.RefObject<HTMLElement>, size: { width: number; height: number }) {
  const reduced = !!useReducedMotion();
  const [moved, setMoved] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  /** The finger's speed in pixels per millisecond, and when it was last seen moving. */
  const speed = useRef({ x: 0, y: 0, at: 0 });
  const frame = useRef(0);

  const turn = useCallback(
    (by: Partial<Look>) => {
      const now = look.get();
      look.set(clampLook({ heading: now.heading + (by.heading ?? 0), pitch: now.pitch + (by.pitch ?? 0), fov: now.fov + (by.fov ?? 0) }));
    },
    [look]
  );
  const halt = useCallback(() => cancelAnimationFrame(frame.current), []);
  useEffect(() => halt, [halt]);

  // The page must not scroll or zoom instead, which only a listener that isn't passive can prevent.
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      turn({ fov: Math.sign(e.deltaY) * Math.min(6, Math.abs(e.deltaY) / 12) });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [ref, turn]);

  const drag = (dx: number, dy: number) => {
    const scale = degreesPerPixel(look.get().fov, size.width || 1, size.height || 1);
    turn({ heading: -dx * scale, pitch: dy * scale });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    halt();
    speed.current = { x: 0, y: 0, at: e.timeStamp };
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const before = pointers.current.get(e.pointerId);
    if (!before) return;
    const others = pointers.current.size > 1;
    const spreadBefore = others ? spread([...pointers.current.values()]) : 0;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (others) {
      const spreadNow = spread([...pointers.current.values()]);
      if (spreadBefore > 0 && spreadNow > 0) turn({ fov: look.get().fov * (spreadBefore / spreadNow - 1) });
      return;
    }
    const dx = e.clientX - before.x;
    const dy = e.clientY - before.y;
    const ms = Math.max(8, e.timeStamp - speed.current.at);
    speed.current = { x: dx / ms, y: dy / ms, at: e.timeStamp };
    drag(dx, dy);
    if (!moved) setMoved(true);
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (!pointers.current.delete(e.pointerId) || pointers.current.size > 0 || reduced || e.timeStamp - speed.current.at > REST_MS) return;
    let { x, y } = speed.current;
    let last = performance.now();
    const glide = (now: number) => {
      const ms = Math.max(0, now - last);
      last = now;
      const kept = Math.exp(-ms / GLIDE_MS);
      x *= kept;
      y *= kept;
      if (Math.hypot(x, y) < 0.02) return;
      drag(x * ms, y * ms);
      frame.current = requestAnimationFrame(glide);
    };
    frame.current = requestAnimationFrame(glide);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    const by = KEYS[e.key];
    if (!by || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    halt();
    turn(by);
    setMoved(true);
  };

  return { moved, zoom: (direction: 1 | -1) => turn({ fov: -direction * ZOOM_STEP }), bind: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp, onKeyDown } };
}
