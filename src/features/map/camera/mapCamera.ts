/**
 * Turning and tilting the search map. Pure; `useMapCamera` drives the map with it.
 *
 * Only Google's vector map can turn and tilt. Whether a visitor may do it by
 * hand is otherwise decided by check boxes on the map ID in Google Cloud, which
 * are off for a new map ID, so we say it here: a new key or map ID then can't
 * lock the map again.
 */

export interface CameraAngle {
  /** Compass degrees at the top of the screen: 0 is north, 90 east. */
  heading: number;
  /** Degrees from straight down. */
  tilt: number;
}

export const NORTH_AND_FLAT: CameraAngle = { heading: 0, tilt: 0 };

export const TURN_STEP_DEG = 45;
export const TILT_STEP_DEG = 22.5;
/** The most Google's vector map leans (less when zoomed out: Google holds it back itself). */
export const MAX_TILT_DEG = 67.5;
export const CAMERA_MOVE_MS = 350;

/** Lets visitors turn and tilt the map by hand: Shift + drag, or two fingers. */
export const handMoves = (enabled: boolean): google.maps.MapOptions => ({
  headingInteractionEnabled: enabled,
  tiltInteractionEnabled: enabled,
});

/** Map options for a map ID. Without one Google draws a flat picture map, which keeps our own colours. */
export const mapIdOptions = (mapId: string | undefined): google.maps.MapOptions =>
  mapId ? { mapId, renderingType: 'VECTOR', ...handMoves(true) } : {};

export const normalHeading = (deg: number): number => ((deg % 360) + 360) % 360;

export const clampTilt = (deg: number): number => Math.min(MAX_TILT_DEG, Math.max(0, deg));

/** Degrees to turn from one heading to another the short way round (-180 to 180). */
export const shortestTurn = (from: number, to: number): number => {
  const turn = normalHeading(to - from);
  return turn > 180 ? turn - 360 : turn;
};

/** The angle part of the way (`progress` 0 to 1) through a move, easing out. */
export const angleBetween = (from: CameraAngle, to: CameraAngle, progress: number): CameraAngle => {
  const p = 1 - Math.pow(1 - Math.min(1, Math.max(0, progress)), 3);
  return {
    heading: normalHeading(from.heading + shortestTurn(from.heading, to.heading) * p),
    tilt: from.tilt + (to.tilt - from.tilt) * p,
  };
};
