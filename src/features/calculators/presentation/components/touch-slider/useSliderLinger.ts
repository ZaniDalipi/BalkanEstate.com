import { useCallback, useEffect, useRef, useState } from 'react';
import { REST_DELAY_MS } from './touchSliderSizes';

/**
 * "Lit" state lingers past the release so the thumb settles instead of
 * snapping back the instant the finger lifts. Wraps the drag callbacks.
 */
export function useSliderLinger(onDragStart?: () => void, onDragEnd?: () => void) {
  const [lingering, setLingering] = useState(false);
  const restTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleStart = useCallback(() => {
    if (restTimer.current) clearTimeout(restTimer.current);
    setLingering(true);
    onDragStart?.();
  }, [onDragStart]);

  const handleEnd = useCallback(() => {
    if (restTimer.current) clearTimeout(restTimer.current);
    restTimer.current = setTimeout(() => setLingering(false), REST_DELAY_MS);
    onDragEnd?.();
  }, [onDragEnd]);

  useEffect(() => () => { if (restTimer.current) clearTimeout(restTimer.current); }, []);

  return { lingering, handleStart, handleEnd };
}
