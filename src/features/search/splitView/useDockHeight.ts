import { useLayoutEffect } from 'react';
import type React from 'react';

/** Room kept below the dock before the map's own top-left overlays start. */
const GAP_PX = 12;

/**
 * Publish the dock's real height as `--map-dock-h` on the map panel, so the
 * map's top-left overlays clear it even when its quick filters wrap onto a
 * second row. The panel's class sets a one-row default (`splitMapPanelClass`);
 * this inline value overrides it while the dock is shown and is removed after.
 */
export function useDockHeight(ref: React.RefObject<HTMLElement>, shown: boolean): void {
  useLayoutEffect(() => {
    const dock = ref.current;
    const panel = dock?.parentElement;
    if (!shown || !dock || !panel || typeof ResizeObserver === 'undefined') return undefined;
    const publish = () => panel.style.setProperty('--map-dock-h', `${dock.offsetHeight + GAP_PX}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(dock);
    return () => {
      observer.disconnect();
      panel.style.removeProperty('--map-dock-h');
    };
  }, [ref, shown]);
}
