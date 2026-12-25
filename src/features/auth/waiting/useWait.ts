import { useCallback, useEffect, useState } from 'react';
import { retryAfterOf, secondsLeft } from './waitTime';

export interface Wait {
  /** Seconds until the next try, 0 when there is nothing to wait for. */
  left: number;
  /** How long the wait was when it began, for the text that is read out once. */
  total: number;
  /** Starts the countdown when the error asks for one, and says whether it did. */
  startFrom: (error: unknown) => boolean;
  clear: () => void;
}

/** Counts down to the moment the server takes another try. Kept as a point in time, so a sleeping phone does not slow it. */
export const useWait = (): Wait => {
  const [wait, setWait] = useState<{ until: number; total: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const left = wait ? secondsLeft(wait.until, now) : 0;
  const isRunning = left > 0;

  useEffect(() => {
    if (!isRunning) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  const startFrom = useCallback((error: unknown): boolean => {
    const seconds = retryAfterOf(error);
    if (seconds === null) return false;
    // One point in time for both, or the first second shown is one too many.
    const start = Date.now();
    setNow(start);
    setWait({ until: start + seconds * 1000, total: seconds });
    return true;
  }, []);
  const clear = useCallback(() => setWait(null), []);

  return { left, total: wait?.total ?? 0, startFrom, clear };
};
