import { useEffect, useRef, useState } from 'react';

/** Long enough to read as a deliberate change, short enough never to feel slow. */
export const REFRESH_MS = 380;

/**
 * True for a short moment each time `signature` changes (not on the first
 * render), so a list that changed in place can show its placeholders and
 * then fade the new content in, instead of swapping without a sign.
 */
export function useRefreshing(signature: string, ms = REFRESH_MS): boolean {
  const [refreshing, setRefreshing] = useState(false);
  const first = useRef(signature);
  useEffect(() => {
    if (signature === first.current) return undefined;
    first.current = signature;
    setRefreshing(true);
    const timer = window.setTimeout(() => setRefreshing(false), ms);
    return () => window.clearTimeout(timer);
  }, [signature, ms]);
  return refreshing;
}
