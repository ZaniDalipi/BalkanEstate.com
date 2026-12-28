/**
 * A home's own 360° tour: one whole-sphere (equirectangular) picture per
 * room, optionally placed on the home's floor plan so visitors can walk
 * from room to room and see where they stand. Pure rules only.
 */
import { PROPERTY_IMAGE_TAGS, isPropertyImageTag, type PropertyImageTag } from '../../../config/propertyImageTags';

/** The rooms photos can show; their names are already translated on the site. */
export const TOUR_ROOM_KINDS = PROPERTY_IMAGE_TAGS;
export const MAX_TOUR_ROOMS = 20;
export const MAX_ROOM_NAME = 40;

/** A sphere unrolled is exactly twice as wide as high; cameras round a little. */
const MIN_RATIO = 1.95;
const MAX_RATIO = 2.05;
/** Below this the walls are a blur once a screen shows a quarter of the circle. */
export const MIN_PANORAMA_WIDTH = 2048;
/** The largest size kept: sharp on a big screen, and phones can still hold it. */
export const MAX_PANORAMA_WIDTH = 5760;

export interface TourSpot {
  /** Percent of the plan's width and height, 0–100. */
  x: number;
  y: number;
  /** Which way the middle of the picture faces: degrees clockwise from the plan's top. */
  angle: number;
  /** Which of the home's floor plans (0 = the first, also when absent). */
  floor?: number;
}

export interface TourRoom {
  id: string;
  kind: PropertyImageTag;
  /** The owner's own name for it ("Master bedroom"); else the kind's name is shown. */
  name?: string;
  url: string;
  publicId?: string;
  width: number;
  height: number;
  spot?: TourSpot;
}

export type PublicTourRoom = Omit<TourRoom, 'publicId'>;

export type PanoramaProblem = 'PANORAMA_SHAPE' | 'PANORAMA_SMALL';

/** Why a picture can't be a room of the tour, or null when it can. */
export const panoramaProblem = (width: number, height: number): PanoramaProblem | null => {
  const ratio = height > 0 ? width / height : 0;
  if (ratio < MIN_RATIO || ratio > MAX_RATIO) return 'PANORAMA_SHAPE';
  return width < MIN_PANORAMA_WIDTH ? 'PANORAMA_SMALL' : null;
};

const inRange = (v: unknown, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max;

/** Most floor plans a home can have (MAX_FLOORPLANS of a listing). */
const MAX_FLOORS = 10;

export const parseSpot = (raw: unknown): { ok: true; value: TourSpot | undefined } | { ok: false } => {
  if (raw === undefined || raw === null) return { ok: true, value: undefined };
  if (typeof raw !== 'object') return { ok: false };
  const { x, y, angle, floor } = raw as Record<string, unknown>;
  if (!inRange(x, 100) || !inRange(y, 100) || !inRange(angle, 360)) return { ok: false };
  if (floor !== undefined && (!Number.isInteger(floor) || !inRange(floor, MAX_FLOORS - 1))) return { ok: false };
  return { ok: true, value: { x, y, angle: angle === 360 ? 0 : angle, ...(floor ? { floor: floor as number } : {}) } };
};

export type Parsed<T> = { ok: true; value: T } | { ok: false; field: 'kind' | 'name' | 'spot' | 'rooms' };

/** What the room is and what it is called, as the owner typed it. */
export const parseRoomLabel = (kind: unknown, name: unknown): Parsed<Pick<TourRoom, 'kind' | 'name'>> => {
  if (!isPropertyImageTag(kind)) return { ok: false, field: 'kind' };
  if (name === undefined || name === null) return { ok: true, value: { kind } };
  if (typeof name !== 'string' || name.trim().length > MAX_ROOM_NAME) return { ok: false, field: 'name' };
  return { ok: true, value: name.trim() ? { kind, name: name.trim() } : { kind } };
};

/**
 * The tour after an edit: `body` lists every room once (by id), in its new
 * order, with its kind, name and place. Pictures can't be changed this way.
 */
export const parseTourRooms = (body: unknown, current: readonly TourRoom[]): Parsed<TourRoom[]> => {
  if (!Array.isArray(body) || body.length !== current.length) return { ok: false, field: 'rooms' };
  const left = new Map(current.map((r) => [r.id, r]));
  const value: TourRoom[] = [];
  for (const item of body as unknown[]) {
    const raw = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
    const room = typeof raw.id === 'string' ? left.get(raw.id) : undefined;
    if (!room) return { ok: false, field: 'rooms' };
    left.delete(room.id);
    const label = parseRoomLabel(raw.kind, raw.name);
    if (label.ok === false) return label;
    const spot = parseSpot(raw.spot);
    if (spot.ok === false) return { ok: false, field: 'spot' };
    const { id, url, publicId, width, height } = room;
    value.push({ id, ...label.value, url, ...(publicId ? { publicId } : {}), width, height, ...(spot.value ? { spot: spot.value } : {}) });
  }
  return { ok: true, value };
};

const sameSpot = (a: TourSpot | undefined, b: TourSpot | undefined) => a?.x === b?.x && a?.y === b?.y && a?.angle === b?.angle;

/** True when the edit puts a room somewhere new on the plan (which needs a plan). */
export const placesRooms = (before: readonly TourRoom[], after: readonly TourRoom[]): boolean =>
  after.some((r) => r.spot && !sameSpot(r.spot, before.find((b) => b.id === r.id)?.spot));

/** The rooms as visitors get them: no storage keys, nothing half-stored. */
export const publicTourRooms = (rooms: readonly TourRoom[] | undefined): PublicTourRoom[] =>
  (rooms ?? [])
    .filter((r) => r.id && r.url)
    .map((r) => ({
      id: r.id,
      kind: r.kind,
      ...(r.name ? { name: r.name } : {}),
      url: r.url,
      width: r.width,
      height: r.height,
      ...(r.spot ? { spot: { x: r.spot.x, y: r.spot.y, angle: r.spot.angle } } : {}),
    }));
