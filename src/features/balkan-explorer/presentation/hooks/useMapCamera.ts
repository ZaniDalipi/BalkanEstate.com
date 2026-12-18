import { useCallback, useRef, useState } from 'react';
import { ZOOM_STEP, isZoomedIn, maxViewWidth, zoomView } from '../../domain/mapCamera';
import type { ViewBox } from '../../domain/mapProjection';

interface Manual {
  /** The explorer's view this one was moved from: a new selection or a reset drops it. */
  base: ViewBox;
  view: ViewBox;
  /** Set by drags, pinches and the wheel: the camera follows at once instead of springing. */
  instant: boolean;
}

/**
 * The view the map shows: the explorer's own (the whole region, or the
 * selected country) until the visitor zooms or drags, then theirs. Choosing a
 * country or resetting the map hands the camera back to the explorer.
 */
export function useMapCamera(base: ViewBox) {
  const [manual, setManual] = useState<Manual | null>(null);
  const current = manual && manual.base === base ? manual : null;
  const view = current?.view ?? base;

  // Gesture handlers run outside React's render: they read the latest values here.
  const latest = useRef({ base, view });
  latest.current = { base, view };

  const moveTo = useCallback((next: ViewBox, instant: boolean) => {
    setManual({ base: latest.current.base, view: next, instant });
  }, []);
  const zoomBy = useCallback((factor: number) => moveTo(zoomView(latest.current.view, factor), false), [moveTo]);
  const zoomIn = useCallback(() => zoomBy(ZOOM_STEP), [zoomBy]);
  const zoomOut = useCallback(() => zoomBy(1 / ZOOM_STEP), [zoomBy]);
  const clear = useCallback(() => setManual(null), []);

  return {
    view,
    instant: current?.instant ?? false,
    /** Moved by hand from the explorer's view (zoom level aside, a drag alone counts too). */
    moved: current !== null,
    zoomedIn: isZoomedIn(view, base),
    /** Closer than the whole map: there is somewhere to drag to. */
    canPan: view.w < maxViewWidth(view.w / view.h) * 0.98,
    latest,
    moveTo,
    zoomIn,
    zoomOut,
    clear,
  };
}

export type MapCamera = ReturnType<typeof useMapCamera>;
