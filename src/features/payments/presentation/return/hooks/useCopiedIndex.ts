import { useEffect, useRef, useState } from 'react';

const COPIED_FOR_MS = 2000;

/** Copies a text to the clipboard and remembers which item was copied, for 2 s. */
export function useCopiedIndex() {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const copy = async (text: string, index: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopiedIndex(null), COPIED_FOR_MS);
    } catch {
      // Copying is not allowed here: nothing to show.
    }
  };

  return { copiedIndex, copy };
}
