import { useCallback, useEffect, useRef, useState } from 'react';

export type ShareResult = 'idle' | 'copied' | 'failed';

/** How long "Link copied" stays on the button. */
const NOTICE_MS = 2200;

/**
 * Share a link: the system share sheet where there is one (phones), else the
 * clipboard. `result` says what happened, for a short notice; closing the
 * share sheet without sharing is not a failure.
 */
export function useShareLink() {
  const [result, setResult] = useState<ShareResult>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const show = useCallback((next: ShareResult) => {
    setResult(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setResult('idle'), NOTICE_MS);
  }, []);

  const share = useCallback(async (url: string, title: string) => {
    if (typeof navigator.share === 'function') {
      try { await navigator.share({ title, url }); } catch { /* closed without sharing */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      show('copied');
    } catch {
      show('failed');
    }
  }, [show]);

  return { result, share };
}
