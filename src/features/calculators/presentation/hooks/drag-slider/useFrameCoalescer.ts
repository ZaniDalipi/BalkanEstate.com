import { useCallback, useEffect, useRef } from 'react';

/**
 * At most one `commit` per painted frame: pointer positions are parked and the
 * latest one is applied in the next `requestAnimationFrame`, so a 120 Hz touch
 * stream can't outrun React's render. The pending frame is dropped on unmount.
 */
export function useFrameCoalescer(commit: (clientX: number) => void) {
  // Latest pointer x waiting to be applied, plus the rAF handle that will apply
  // it. `scheduled` is tracked separately from the handle so the "already
  // queued" check stays correct no matter when the callback runs relative to
  // the assignment of the handle.
  const pendingX = useRef<number | null>(null);
  const scheduled = useRef(false);
  const frame = useRef<number | null>(null);

  const cancelFrame = useCallback(() => {
    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }
    scheduled.current = false;
    pendingX.current = null;
  }, []);

  const schedule = useCallback((clientX: number) => {
    pendingX.current = clientX;
    if (scheduled.current) return;
    scheduled.current = true;
    frame.current = requestAnimationFrame(() => {
      scheduled.current = false;
      const x = pendingX.current;
      pendingX.current = null;
      if (x !== null) commit(x);
    });
  }, [commit]);

  /** The position still waiting for a frame (or null), with that frame dropped. */
  const takePending = useCallback((): number | null => {
    const x = pendingX.current;
    cancelFrame();
    return x;
  }, [cancelFrame]);

  useEffect(() => cancelFrame, [cancelFrame]);

  return { schedule, takePending };
}
