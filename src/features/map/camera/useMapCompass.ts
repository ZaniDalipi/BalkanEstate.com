import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { angleBetween, CAMERA_MOVE_MS, normalHeading, NORTH_AND_FLAT, type CameraAngle } from './mapCamera';

export interface MapCompass extends CameraAngle {
  /** False on a picture (raster) map, which can't turn or tilt. */
  canMove: boolean;
  /** North up and seen from straight above. */
  reset: () => void;
}

const readAngle = (map: google.maps.Map): CameraAngle => ({
  heading: map.getHeading() ?? 0,
  tilt: map.getTilt() ?? 0,
});

/** The map's angle as it is now, and a way to straighten it. Call it low in the tree: it renders while the map turns. */
export function useMapCompass(map: google.maps.Map | null): MapCompass {
  const reduceMotion = !!useReducedMotion();
  const [angle, setAngle] = useState<CameraAngle>(NORTH_AND_FLAT);
  const [canMove, setCanMove] = useState(false);
  const frame = useRef(0);

  const stop = useCallback(() => cancelAnimationFrame(frame.current), []);

  useEffect(() => {
    if (!map) return;
    const readKind = () => setCanMove(String(map.getRenderingType()) === 'VECTOR');
    const read = () => {
      const now = readAngle(map);
      const next = { heading: Math.round(normalHeading(now.heading)) % 360, tilt: Math.round(now.tilt) };
      setAngle((shown) => (shown.heading === next.heading && shown.tilt === next.tilt ? shown : next));
    };
    readKind();
    read();
    const listeners = [
      map.addListener('renderingtype_changed', readKind),
      map.addListener('heading_changed', read),
      map.addListener('tilt_changed', read),
    ];
    // Whoever grabs the map owns it: a press or a swipe on it ends the move.
    const div = map.getDiv();
    div.addEventListener('pointerdown', stop, true);
    div.addEventListener('wheel', stop, { capture: true, passive: true });
    return () => {
      stop();
      listeners.forEach((listener) => listener.remove());
      div.removeEventListener('pointerdown', stop, true);
      div.removeEventListener('wheel', stop, true);
    };
  }, [map, stop]);

  const reset = () => {
    if (!map) return;
    stop();
    if (reduceMotion) {
      map.moveCamera(NORTH_AND_FLAT);
      return;
    }
    const from = readAngle(map);
    const started = performance.now();
    const step = (now: number) => {
      const progress = (now - started) / CAMERA_MOVE_MS;
      map.moveCamera(angleBetween(from, NORTH_AND_FLAT, progress));
      if (progress < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  return { ...angle, canMove, reset };
}
