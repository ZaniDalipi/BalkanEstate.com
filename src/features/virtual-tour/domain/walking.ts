/** Going from room to room: the doorways seen from a room, and which way one faces on entering. */
import { normalizeAngle, signedAngle, type Look } from './sphere';
import { roomFloor, type TourRoom } from './tourRooms';

export interface Doorway {
  roomId: string;
  /** Compass direction on the plan. */
  heading: number;
  pitch: number;
}

/** Markers closer together than this would lie on each other; the nearer room keeps its own. */
const MIN_GAP = 20;
const MAX_DOORWAYS = 5;
/** Nearer rooms are marked lower, as spots on the floor are. */
const NEAR_PITCH = -30;
const FAR_PITCH = -12;

/**
 * The other rooms on this floor as seen from `from`, by their places on the plan.
 * `planRatio` is the plan's width ÷ height (places are in percent of each).
 */
export const doorways = (rooms: readonly TourRoom[], from: TourRoom, planRatio: number): Doorway[] => {
  const here = from.spot;
  if (!here) return [];
  const others = rooms
    .filter((r) => r.id !== from.id && r.spot && roomFloor(r) === roomFloor(from))
    .map((r) => {
      const dx = (r.spot!.x - here.x) * planRatio;
      const dy = r.spot!.y - here.y;
      return { roomId: r.id, heading: normalizeAngle((Math.atan2(dx, -dy) * 180) / Math.PI), distance: Math.hypot(dx, dy) };
    })
    .filter((o) => o.distance > 0.5)
    .sort((a, b) => a.distance - b.distance);
  const farthest = others[others.length - 1]?.distance ?? 1;
  const kept: typeof others = [];
  for (const o of others) {
    if (kept.length < MAX_DOORWAYS && kept.every((k) => Math.abs(signedAngle(k.heading - o.heading)) >= MIN_GAP)) kept.push(o);
  }
  return kept.map(({ roomId, heading, distance }) => ({ roomId, heading, pitch: NEAR_PITCH + (FAR_PITCH - NEAR_PITCH) * (distance / farthest) }));
};

export interface Entrance {
  /** Which way to face in the new room. */
  heading: number;
  /** Compass direction of the middle of the new room's picture. */
  center: number;
  /** How far to turn the picture being left, so it stands still while the other fades in. */
  shift: number;
}

/**
 * Enter `next` while facing `look`. Between two rooms on the plan the visitor
 * keeps facing the same way. A room that is not on the plan has no compass:
 * it opens on the middle of its picture.
 */
export const enterRoom = (look: Pick<Look, 'heading'>, previous: Pick<TourRoom, 'spot'> | undefined, next: Pick<TourRoom, 'spot'>): Entrance => {
  if (!next.spot) return { heading: look.heading, center: look.heading, shift: 0 };
  if (previous?.spot) return { heading: look.heading, center: next.spot.angle, shift: 0 };
  return { heading: next.spot.angle, center: next.spot.angle, shift: next.spot.angle - look.heading };
};
