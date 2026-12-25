import { useEffect, useRef, useState } from 'react';

/** The option the switch shows, and `select`, which shows a tap at once and tells the parent two frames later. */
export function useShownValue(value: string, onChange: (value: string) => void) {
  // The switch shows the tapped option at once and tells the parent two frames
  // later: the orb's transform transition is then already running on the
  // compositor, so the heavy work the parent does (mounting the map, swapping
  // the list) can't stall the slide.
  const [shownValue, setShownValue] = useState(value);
  const pendingFrame = useRef<number | null>(null);

  useEffect(() => {
    setShownValue(value);
  }, [value]);

  useEffect(() => () => {
    if (pendingFrame.current !== null) cancelAnimationFrame(pendingFrame.current);
  }, []);

  const select = (next: string) => {
    if (next === shownValue) return;
    setShownValue(next);
    if (pendingFrame.current !== null) cancelAnimationFrame(pendingFrame.current);
    pendingFrame.current = requestAnimationFrame(() => {
      pendingFrame.current = requestAnimationFrame(() => {
        pendingFrame.current = null;
        onChange(next);
      });
    });
  };

  return { shownValue, select };
}
