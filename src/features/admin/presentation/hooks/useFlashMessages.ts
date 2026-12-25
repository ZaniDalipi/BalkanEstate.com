import { useEffect, useRef, useState } from 'react';

/**
 * An admin screen's error and success messages. `flashError` shows an error
 * for 5 seconds and `flashSuccess` a success for 3; each message clears on
 * its own timer, and the timers stop when the screen closes.
 */
export function useFlashMessages() {
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const timers = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const later = (fn: () => void, ms: number) => {
    const id = setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  };

  const flashError = (message: string) => {
    setError(message);
    later(() => setError(null), 5000);
  };

  const flashSuccess = (message: string) => {
    setSuccessMessage(message);
    later(() => setSuccessMessage(null), 3000);
  };

  return { error, setError, successMessage, flashError, flashSuccess };
}
