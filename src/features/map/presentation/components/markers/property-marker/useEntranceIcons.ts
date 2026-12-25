import React, { useState, useEffect } from 'react';
import type L from 'leaflet';

/** The splash screen stamps the time it finished on window (see SplashScreen). */
type SplashWindow = Window & { __balkanestateSplashDone?: number };

/**
 * The fly-in after the splash: on when the splash finished under 5 s ago, off
 * 3.5 s later (with the wrapped icons and the splash stamp dropped).
 */
export function useEntranceIcons() {
  // Entrance animation: check if splash screen just completed
  const [animateEntrance, setAnimateEntrance] = useState(() => {
    const splashDone = (window as SplashWindow).__balkanestateSplashDone;
    return !!(splashDone && Date.now() - splashDone < 5000);
  });

  // The fly-in wrapper is per marker (each flies in from its own direction), so
  // it cannot come from the shared icon cache. Holding the wrapped icons here
  // keeps their identity stable for as long as the animation runs, which is
  // what stops an unrelated render — a hover, a poll — from handing every
  // marker a new icon and restarting the cascade halfway through.
  const entranceIconsRef = React.useRef<Map<string, L.DivIcon>>(new Map());

  // Clear entrance animation flag after all fly-in animations complete
  useEffect(() => {
    if (!animateEntrance) return;
    const timer = setTimeout(() => {
      setAnimateEntrance(false);
      // Wrapped icons are only good for the cascade they were built for.
      entranceIconsRef.current.clear();
      delete (window as SplashWindow).__balkanestateSplashDone;
    }, 3500);
    return () => clearTimeout(timer);
  }, [animateEntrance]);

  return { animateEntrance, entranceIconsRef };
}
