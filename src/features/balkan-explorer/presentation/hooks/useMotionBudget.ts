import { useEffect, useState } from 'react';

/** How long the travelling lights keep running after the section is seen or touched. */
const LIVELY_MS = 12_000;

function saveDataOn(): boolean {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return connection?.saveData === true;
}

/**
 * Keeps the map's looping animation cheap. The lights travel only while the
 * section is on screen, the tab is visible, the visitor has not asked for
 * reduced motion or data saving, and only for a short while after the section
 * appears or the selection changes; then the map rests (the CSS and SMIL
 * loops are removed from the page, so the compositor has nothing to do).
 * `nudge` restarts the window: pass anything that changes when the visitor acts.
 */
export function useMotionBudget(active: boolean, reduceMotion: boolean, nudge: unknown): boolean {
  const [visible, setVisible] = useState(() => typeof document === 'undefined' || document.visibilityState !== 'hidden');
  const [lively, setLively] = useState(false);

  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState !== 'hidden');
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);

  useEffect(() => {
    if (!active || reduceMotion) { setLively(false); return undefined; }
    setLively(true);
    const timer = window.setTimeout(() => setLively(false), LIVELY_MS);
    return () => window.clearTimeout(timer);
  }, [active, reduceMotion, nudge]);

  return lively && visible && !reduceMotion && !saveDataOn();
}
