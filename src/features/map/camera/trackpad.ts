/**
 * What two fingers on a trackpad mean on the map. Browsers report them as wheel
 * events; Safari alone also reports a twist and a pinch. Pure.
 */
import { clampTilt, normalHeading, type CameraAngle } from './mapCamera';

/** `turn` and `angle` (turn and tilt) are ours; `zoom` is left to Google. */
export type SwipeKind = 'turn' | 'angle' | 'zoom';

/** The same feel as Google's own Shift + drag. */
const DEG_PER_PX = 0.3;
/** Fingers never move perfectly straight: sideways must clearly win. */
const SIDEWAYS_RATIO = 1.5;
/** Movement needed before a swipe shows its direction. */
export const DECIDE_PX = 4;
/** A pause this long starts a new swipe. */
export const SWIPE_GAP_MS = 180;
const LINE_PX = 16;

export interface WheelMove { dx: number; dy: number }

/** Wheel movement in pixels (some mice report lines). */
export const wheelMove = (e: Pick<WheelEvent, 'deltaX' | 'deltaY' | 'deltaMode'>): WheelMove => {
  const unit = e.deltaMode === 1 ? LINE_PX : 1;
  return { dx: e.deltaX * unit, dy: e.deltaY * unit };
};

/** What a swipe is, from how far it went so far; null while it is too short to tell. */
export const swipeKind = ({ dx, dy }: WheelMove, shift: boolean): SwipeKind | null => {
  if (shift) return 'angle';
  if (Math.abs(dx) + Math.abs(dy) < DECIDE_PX) return null;
  return Math.abs(dx) > Math.abs(dy) * SIDEWAYS_RATIO ? 'turn' : 'zoom';
};

/** The map's angle after a bit of swipe: it follows the fingers, as under a drag. */
export const swipeAngle = (now: CameraAngle, { dx, dy }: WheelMove, kind: 'turn' | 'angle'): CameraAngle => ({
  heading: normalHeading(now.heading - dx * DEG_PER_PX),
  tilt: kind === 'angle' ? clampTilt(now.tilt + dy * DEG_PER_PX) : now.tilt,
});

/** Safari's twist (degrees clockwise) and pinch, counted from where the fingers landed. */
export const twistCamera = (
  start: { heading: number; zoom: number },
  { rotation, scale }: { rotation: number; scale: number },
): { heading: number; zoom: number } => ({
  heading: normalHeading(start.heading - rotation),
  zoom: start.zoom + (scale > 0 ? Math.log2(scale) : 0),
});
