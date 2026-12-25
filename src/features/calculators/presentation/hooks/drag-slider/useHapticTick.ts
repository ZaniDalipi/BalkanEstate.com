import { useCallback, useRef } from 'react';
import type { MutableRefObject } from 'react';

/** Shortest pulse most phones will actually render, in ms. */
const HAPTIC_MS = 5;
/** Don't buzz more often than this — a fast drag would otherwise stutter. */
const HAPTIC_INTERVAL_MS = 24;

/**
 * A tiny tick on each step, so a touch drag feels mechanical rather than inert,
 * on devices with the Vibration API, unless `haptics` is off.
 */
export function useHapticTick(latest: MutableRefObject<{ haptics: boolean }>) {
  const lastBuzz = useRef(0);
  return useCallback(() => {
    if (!latest.current.haptics) return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    const now = Date.now();
    if (now - lastBuzz.current < HAPTIC_INTERVAL_MS) return;
    lastBuzz.current = now;
    try {
      navigator.vibrate(HAPTIC_MS);
    } catch {
      /* vibration is a nicety; never let it break the drag */
    }
  }, [latest]);
}
