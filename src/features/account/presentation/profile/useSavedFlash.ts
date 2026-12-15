import { useCallback, useEffect, useRef, useState } from 'react';
import { SAVED_FLASH_MS } from '../../domain/accountConstants';

/** "Saved" on the save button for two seconds; `after` runs when it goes. The timer stops on unmount. */
export function useSavedFlash() {
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const flash = useCallback((after?: () => void) => {
    setSaved(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { setSaved(false); after?.(); }, SAVED_FLASH_MS);
  }, []);

  return { saved, flash };
}
