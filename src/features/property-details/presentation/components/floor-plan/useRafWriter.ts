import { useCallback, useEffect, useRef } from 'react';

/**
 * Runs `write` at most once per animation frame, however often it is asked for, and
 * cancels a pending frame on unmount. The pan/zoom views write their transform straight
 * to the DOM this way instead of re-rendering on every pointer move.
 */
export function useRafWriter(write: () => void) {
  const frameRef = useRef<number | null>(null);
  const writeRef = useRef(write);
  writeRef.current = write;

  useEffect(() => () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
  }, []);

  return useCallback(() => {
    if (frameRef.current !== null) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      writeRef.current();
    });
  }, []);
}
