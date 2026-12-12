/**
 * Pure rules of the floor-plan photo placer: where a pointer lands on the
 * plan, which way a camera faces, how the plan fits its stage, and what is
 * saved. No React, no DOM.
 */
import type { FloorplanSpot } from '@/src/shared/types/property.types';
import { normalizeAngle } from '@/src/shared/utils/validation';
import { spotFloor } from '@/src/shared/utils/floorplans';

/** Distance of the aim handle from the camera, in screen pixels. */
export const HANDLE_DISTANCE = 44;
/** Breathing room kept around the plan inside its stage, in pixels. */
export const STAGE_PADDING = 16;
/** Closer than this (pixels) to the camera, the pointer gives no direction. */
const AIM_DEAD_ZONE = 12;
/** One press of turn left / right, in degrees. */
export const TURN_STEP = 45;

export type Spots = (FloorplanSpot | undefined)[];
export interface Size { width: number; height: number }
export interface PlanRect { left: number; top: number; width: number; height: number }

/** The photo selected first: the first one not on the plan yet, else the first. */
export function firstUnplacedIndex(spots: Spots): number {
    const i = spots.findIndex(s => !s);
    return i >= 0 ? i : 0;
}

/** The next photo after `after` (wrapping) still to place, or -1. */
export function nextUnplaced(after: number, list: Spots): number {
    for (let k = 1; k <= list.length; k++) {
        const i = (after + k) % list.length;
        if (!list[i]) return i;
    }
    return -1;
}

/** The plan's on-screen box: as big as fits the stage, or null until both sizes are known. */
export function fitPlan(stage: Size, natural: Size, padding = STAGE_PADDING): Size | null {
    const scale = natural.width && stage.width
        ? Math.min((stage.width - padding * 2) / natural.width, (stage.height - padding * 2) / natural.height)
        : 0;
    return scale > 0
        ? { width: Math.floor(natural.width * scale), height: Math.floor(natural.height * scale) }
        : null;
}

/** Pointer position as plan percentages, clamped to the plan. */
export function pointOnPlan(rect: PlanRect, clientX: number, clientY: number): { x: number; y: number } {
    return {
        x: Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100)),
        y: Math.min(100, Math.max(0, ((clientY - rect.top) / rect.height) * 100)),
    };
}

/** Angle from a spot to the pointer, clockwise from up; null if too close to tell. */
export function angleToPointer(rect: PlanRect, spot: FloorplanSpot, clientX: number, clientY: number): number | null {
    const dx = clientX - (rect.left + (spot.x / 100) * rect.width);
    const dy = clientY - (rect.top + (spot.y / 100) * rect.height);
    if (Math.hypot(dx, dy) < AIM_DEAD_ZONE) return null;
    return normalizeAngle((Math.atan2(dx, -dy) * 180) / Math.PI);
}

/** Screen offset of the aim handle for a camera facing `angle`. */
export function handleOffset(angle: number): { dx: number; dy: number } {
    return {
        dx: Math.sin((angle * Math.PI) / 180) * HANDLE_DISTANCE,
        dy: -Math.cos((angle * Math.PI) / 180) * HANDLE_DISTANCE,
    };
}

/** `spots` with one spot patched (a missing spot starts centred, facing up). */
export function patchSpot(spots: Spots, index: number, patch: Partial<FloorplanSpot>): Spots {
    const next = [...spots];
    const current = next[index] ?? { x: 50, y: 50, angle: 0 };
    next[index] = { ...current, ...patch };
    return next;
}

/** `spots` with one spot taken off the plan. */
export function clearSpot(spots: Spots, index: number): Spots {
    const next = [...spots];
    next[index] = undefined;
    return next;
}

/** The spot, if it is on the given floor. */
export function spotOnFloor(spot: FloorplanSpot | undefined, floor: number): FloorplanSpot | undefined {
    return spot && spotFloor(spot) === floor ? spot : undefined;
}

/** Cameras on each floor. */
export function countOnFloor(spots: Spots, floor: number): number {
    return spots.filter(sp => sp && spotFloor(sp) === floor).length;
}

/** What Save hands back: the first floor (0) is stored without a floor. */
export function spotsForSave(spots: Spots): Spots {
    return spots.map(sp => {
        if (!sp) return undefined;
        const { floor: f, ...rest } = sp;
        return f ? { ...rest, floor: f } : rest;
    });
}
