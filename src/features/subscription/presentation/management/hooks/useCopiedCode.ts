import { useCallback, useEffect, useState } from 'react';

const TICK_MS = 2000;

/** Copies a code to the clipboard and remembers it for 2 s, for the tick next to it. */
export function useCopiedCode() {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    if (!copiedCode) return;
    const timer = setTimeout(() => setCopiedCode(null), TICK_MS);
    return () => clearTimeout(timer);
  }, [copiedCode]);

  const handleCopyCode = useCallback(async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
    } catch {
      // Clipboard refused: nothing to show
    }
  }, []);

  return { copiedCode, handleCopyCode };
}
