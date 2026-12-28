import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  angleBetween, CAMERA_MOVE_MS, clampTilt, normalHeading, NORTH_AND_FLAT, TILT_STEP_DEG, TURN_STEP_DEG,
  type CameraAngle,
} from './mapCamera';

export interface MapCamera extends CameraAngle {
  /** False on a picture (raster) map, which can't turn or tilt. */
  canMove: boolean;
  turnLeft: () => void;
  turnRight: () => void;
  tiltMore: () => void;
  tiltLess: () => void;
  faceNorth: () => void;
  /** North up and seen from straight above. */
  reset: () => void;
}

const readAngle = (map: google.maps.Map): CameraAngle => ({
  heading: map.getHeading() ?? 0,
  tilt: map.getTilt() ?? 0,
});

/** The map's angle as it is now, and the buttons that change it. Call it low in the tree: it renders while the map turns. */
export function useMapCamera(map: google.maps.Map | null): MapCamera {
  const reduceMotion = !!useReducedMotion();
  const [angle, setAngle] = useState<CameraAngle>(NORTH_AND_FLAT);
  const [canMove, setCanMove] = useState(false);
  // The move under way: quick presses add up instead of starting from halfway.
  const move = useRef<{ frame: number; to: CameraAngle } | null>(null);

  const stop = useCallback(() => {
    if (move.current) cancelAnimationFrame(move.current.frame);
    move.current = null;
  }, []);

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
    // Whoever grabs the map owns it: a press on it ends the move.
    const div = map.getDiv();
    div.addEventListener('pointerdown', stop, true);
    return () => {
      stop();
      listeners.forEach((listener) => listener.remove());
      div.removeEventListener('pointerdown', stop, true);
    };
  }, [map, stop]);

  const moveTo = (change: (now: CameraAngle) => Partial<CameraAngle>) => {
    if (!map) return;
    const from = readAngle(map);
    const base = move.current?.to ?? from;
    const wanted = { ...base, ...change(base) };
    const to = { heading: normalHeading(wanted.heading), tilt: clampTilt(wanted.tilt) };
    stop();
    if (reduceMotion) {
      map.moveCamera(to);
      return;
    }
    const started = performance.now();
    const step = (now: number) => {
      const progress = (now - started) / CAMERA_MOVE_MS;
      map.moveCamera(angleBetween(from, to, progress));
      move.current = progress < 1 ? { frame: requestAnimationFrame(step), to } : null;
    };
    move.current = { frame: requestAnimationFrame(step), to };
  };

  return {
    ...angle,
    canMove,
    turnLeft: () => moveTo((c) => ({ heading: c.heading - TURN_STEP_DEG })),
    turnRight: () => moveTo((c) => ({ heading: c.heading + TURN_STEP_DEG })),
    tiltMore: () => moveTo((c) => ({ tilt: c.tilt + TILT_STEP_DEG })),
    tiltLess: () => moveTo((c) => ({ tilt: c.tilt - TILT_STEP_DEG })),
    faceNorth: () => moveTo(() => ({ heading: 0 })),
    reset: () => moveTo(() => NORTH_AND_FLAT),
  };
}
