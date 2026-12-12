import { describe, it, expect } from 'vitest';
import {
    angleToPointer, clearSpot, countOnFloor, firstUnplacedIndex, fitPlan, handleOffset,
    nextUnplaced, patchSpot, pointOnPlan, spotOnFloor, spotsForSave,
} from '@/src/features/seller/domain/photoPlacer';

const rect = { left: 100, top: 50, width: 400, height: 200 };
const s = (x: number, y: number, angle = 0, floor?: number) => ({ x, y, angle, ...(floor !== undefined ? { floor } : {}) });

describe('photoPlacer domain', () => {
    it('picks the first unplaced photo, else the first; next unplaced wraps', () => {
        expect(firstUnplacedIndex([s(1, 1), undefined, undefined])).toBe(1);
        expect(firstUnplacedIndex([s(1, 1)])).toBe(0);
        expect(nextUnplaced(1, [undefined, s(1, 1), s(2, 2)])).toBe(0);
        expect(nextUnplaced(0, [s(1, 1), s(2, 2)])).toBe(-1);
        expect(nextUnplaced(0, [undefined])).toBe(0);
    });

    it('fits the plan inside the padded stage, or null until sizes are known', () => {
        expect(fitPlan({ width: 1000, height: 800 }, { width: 500, height: 400 })).toEqual({ width: 960, height: 768 });
        expect(fitPlan({ width: 1000, height: 800 }, { width: 0, height: 0 })).toBeNull();
        expect(fitPlan({ width: 0, height: 0 }, { width: 500, height: 400 })).toBeNull();
        expect(fitPlan({ width: 20, height: 20 }, { width: 500, height: 400 })).toBeNull();
    });

    it('maps a pointer to clamped plan percentages', () => {
        expect(pointOnPlan(rect, 300, 150)).toEqual({ x: 50, y: 50 });
        expect(pointOnPlan(rect, 0, 999)).toEqual({ x: 0, y: 100 });
    });

    it('measures the aim clockwise from up, with a 12px dead zone', () => {
        const spot = s(50, 50); // at (300,150)
        expect(angleToPointer(rect, spot, 300, 100)).toBe(0);
        expect(angleToPointer(rect, spot, 350, 150)).toBe(90);
        expect(angleToPointer(rect, spot, 300, 200)).toBe(180);
        expect(angleToPointer(rect, spot, 250, 150)).toBe(270);
        expect(angleToPointer(rect, spot, 305, 155)).toBeNull();
    });

    it('puts the handle 44px out along the angle', () => {
        const h = handleOffset(90);
        expect(h.dx).toBeCloseTo(44);
        expect(h.dy).toBeCloseTo(0);
        expect(handleOffset(0)).toEqual({ dx: 0, dy: -44 });
    });

    it('patches, clears and counts spots without touching the input', () => {
        const spots = [undefined, s(1, 1, 0, 1)];
        expect(patchSpot(spots, 0, { x: 10 })[0]).toEqual({ x: 10, y: 50, angle: 0 });
        expect(clearSpot(spots, 1)[1]).toBeUndefined();
        expect(spots[1]).toEqual(s(1, 1, 0, 1));
        expect(countOnFloor(spots, 1)).toBe(1);
        expect(countOnFloor(spots, 0)).toBe(0);
        expect(spotOnFloor(spots[1], 0)).toBeUndefined();
        expect(spotOnFloor(spots[1], 1)).toBe(spots[1]);
    });

    it('saves the first floor without a floor field', () => {
        expect(spotsForSave([s(1, 2, 3, 0), s(4, 5, 6, 2), undefined])).toEqual([
            { x: 1, y: 2, angle: 3 }, { x: 4, y: 5, angle: 6, floor: 2 }, undefined,
        ]);
    });
});
