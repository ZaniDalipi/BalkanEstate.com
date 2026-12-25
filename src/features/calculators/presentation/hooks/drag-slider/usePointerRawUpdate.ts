import { useEffect } from 'react';
import type { MutableRefObject, RefObject } from 'react';

/**
 * `pointerrawupdate` reports moves as the OS delivers them rather than once
 * per frame, so pairing it with the rAF coalescing means each painted frame
 * uses the freshest position instead of one up to a frame old. Chrome and Edge
 * only; everywhere else the pointermove handler is the whole story.
 */
export function usePointerRawUpdate(
  trackRef: RefObject<HTMLDivElement>,
  isDragging: boolean,
  activePointer: MutableRefObject<number | null>,
  schedule: (clientX: number) => void,
) {
  useEffect(() => {
    const el = trackRef.current;
    if (!el || !isDragging) return;
    if (typeof window === 'undefined' || !('onpointerrawupdate' in window)) return;
    const onRaw = (event: Event) => {
      const e = event as PointerEvent;
      if (activePointer.current !== e.pointerId) return;
      schedule(e.clientX);
    };
    el.addEventListener('pointerrawupdate', onRaw);
    return () => el.removeEventListener('pointerrawupdate', onRaw);
  }, [activePointer, isDragging, schedule, trackRef]);
}
