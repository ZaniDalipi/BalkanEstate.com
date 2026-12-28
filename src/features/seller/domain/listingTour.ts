/** The 360° rooms of a listing being written: pure rules on the list. */
import type { TourRoom } from '@/src/features/virtual-tour';
import { spotFloor } from '@/src/shared/utils/floorplans';

/**
 * The rooms after the floor plans changed: `floorAfter` says where a floor
 * went, or null when its plan is gone or another one, which takes the rooms
 * on it off the plan.
 */
export const remapRoomFloors = (rooms: readonly TourRoom[], floorAfter: (floor: number) => number | null): TourRoom[] =>
  rooms.map((room) => {
    if (!room.spot) return room;
    const next = floorAfter(spotFloor(room.spot));
    const { spot, ...rest } = room;
    if (next === null) return rest;
    const { floor: _floor, ...place } = spot;
    return { ...rest, spot: next > 0 ? { ...place, floor: next } : place };
  });
