import { useRef, type PointerEvent } from 'react';
import { spotFloor } from '@/shared/utils/floorplans';
import { angleToPointer, nextUnplaced, pointOnPlan } from '@/src/features/seller/domain/photoPlacer';
import type { PhotoSpotsState } from './usePhotoSpots';

type Drag =
    | { kind: 'aim'; index: number; pointerId: number; fresh: boolean }
    | { kind: 'move'; index: number; pointerId: number; moved: boolean };

const isSecondaryMouse = (e: PointerEvent) => e.pointerType === 'mouse' && e.button !== 0;

/**
 * Pointer gestures on the plan: tap to place the selected photo and drag to
 * aim it; drag a camera to move it; drag the round handle to turn it. A freshly
 * placed photo hands over to the next one still to place.
 */
export function usePlanPointer(state: PhotoSpotsState) {
    const { spots, selected, floor, updateSpot, selectPhoto, setSelected } = state;
    const planRef = useRef<HTMLDivElement>(null);
    const dragRef = useRef<Drag | null>(null);

    const rect = () => planRef.current!.getBoundingClientRect();
    const capture = (e: PointerEvent) => planRef.current?.setPointerCapture(e.pointerId);

    const onPlanPointerDown = (e: PointerEvent) => {
        if (isSecondaryMouse(e)) return;
        e.preventDefault();
        const { x, y } = pointOnPlan(rect(), e.clientX, e.clientY);
        updateSpot(selected, { x, y, angle: spots[selected]?.angle ?? 0, floor });
        capture(e);
        dragRef.current = { kind: 'aim', index: selected, pointerId: e.pointerId, fresh: !spots[selected] || spotFloor(spots[selected]) !== floor };
    };

    const startMove = (e: PointerEvent, index: number) => {
        if (isSecondaryMouse(e)) return;
        e.preventDefault();
        e.stopPropagation();
        selectPhoto(index);
        capture(e);
        dragRef.current = { kind: 'move', index, pointerId: e.pointerId, moved: false };
    };

    const startAim = (e: PointerEvent, index: number) => {
        if (isSecondaryMouse(e)) return;
        e.preventDefault();
        e.stopPropagation();
        capture(e);
        dragRef.current = { kind: 'aim', index, pointerId: e.pointerId, fresh: false };
    };

    const onPointerMove = (e: PointerEvent) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        if (drag.kind === 'move') {
            drag.moved = true;
            updateSpot(drag.index, pointOnPlan(rect(), e.clientX, e.clientY));
        } else {
            const spot = spots[drag.index];
            if (!spot) return;
            const angle = angleToPointer(rect(), spot, e.clientX, e.clientY);
            if (angle !== null) updateSpot(drag.index, { angle });
        }
    };

    const onPointerUp = (e: PointerEvent) => {
        const drag = dragRef.current;
        if (!drag || drag.pointerId !== e.pointerId) return;
        dragRef.current = null;
        if (planRef.current?.hasPointerCapture(e.pointerId)) planRef.current.releasePointerCapture(e.pointerId);
        if (drag.kind === 'aim' && drag.fresh) {
            const next = nextUnplaced(drag.index, spots);
            if (next >= 0) setSelected(next);
        }
    };

    return { planRef, onPlanPointerDown, startMove, startAim, onPointerMove, onPointerUp };
}

export type PlanPointer = ReturnType<typeof usePlanPointer>;
