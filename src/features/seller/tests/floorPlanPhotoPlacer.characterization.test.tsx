/**
 * Characterization of FloorPlanPhotoPlacer before its split (P3-B6e): the
 * starting photo and floor, placing / aiming / moving a camera with the
 * pointer, the turn and remove buttons, the floor tabs and what Save emits.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import type { FloorplanSpot } from '@/src/shared/types/models';
import FloorPlanPhotoPlacer from '@/src/features/seller/presentation/components/FloorPlanPhotoPlacer';

const tStable = {
    t: (key: string, def?: string, opts?: Record<string, unknown>) => {
        let s = typeof def === 'string' ? def : key;
        if (opts) for (const [k, v] of Object.entries(opts)) s = s.split(`{{${k}}}`).join(String(v));
        return s;
    },
};
vi.mock('react-i18next', () => ({ useTranslation: () => tStable }));

const PLAN = { left: 0, top: 0, width: 1000, height: 500 };

beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1000);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(800);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
        ...PLAN, right: PLAN.width, bottom: PLAN.height, x: 0, y: 0, toJSON: () => ({}),
    } as DOMRect);
    Object.assign(HTMLElement.prototype, {
        setPointerCapture: vi.fn(),
        hasPointerCapture: vi.fn(() => true),
        releasePointerCapture: vi.fn(),
        scrollTo: vi.fn(),
    });
});
afterEach(() => vi.restoreAllMocks());

type Photo = { url: string; floorplanSpot?: FloorplanSpot };
const photo = (n: number, spot?: FloorplanSpot): Photo => ({ url: `https://img.example/p${n}.jpg`, floorplanSpot: spot });

function setup(photos: Photo[], floors = [{ url: 'https://img.example/plan1.jpg', label: 'Floor 1' }]) {
    const onSave = vi.fn();
    const onClose = vi.fn();
    const utils = render(<FloorPlanPhotoPlacer floors={floors} photos={photos} onSave={onSave} onClose={onClose} />);
    return { ...utils, onSave, onClose };
}

/** Loads the hidden plan image so the plan box gets its size. */
function loadPlan(width = 500, height = 400) {
    const hidden = document.querySelector('img.hidden') as HTMLImageElement;
    Object.defineProperty(hidden, 'naturalWidth', { value: width, configurable: true });
    Object.defineProperty(hidden, 'naturalHeight', { value: height, configurable: true });
    fireEvent.load(hidden);
    return screen.getByAltText('Floor plan').parentElement as HTMLElement;
}

const down = (el: Element, x: number, y: number, extra: Record<string, unknown> = {}) =>
    fireEvent.pointerDown(el, { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', button: 0, ...extra });
const move = (el: Element, x: number, y: number) => fireEvent.pointerMove(el, { clientX: x, clientY: y, pointerId: 1 });
const up = (el: Element) => fireEvent.pointerUp(el, { pointerId: 1 });

const save = (onSave: ReturnType<typeof vi.fn>) => {
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    return onSave.mock.calls[0][0] as (FloorplanSpot | undefined)[];
};
const thumb = (n: number) => screen.getByRole('button', { name: `Photo ${n}` });

describe('FloorPlanPhotoPlacer — start', () => {
    it('selects the first photo not yet placed and counts the placed ones', () => {
        setup([photo(1, { x: 10, y: 10, angle: 0 }), photo(2), photo(3)]);
        expect(thumb(2)).toHaveAttribute('aria-current', 'true');
        expect(screen.getByText('1 of 3 placed')).toBeInTheDocument();
        expect(screen.getByText('Not placed yet')).toBeInTheDocument();
        expect(screen.getByText('Tap the plan where this photo was taken, then drag to aim.')).toBeInTheDocument();
    });

    it('selects the first photo when every photo is placed', () => {
        setup([photo(1, { x: 10, y: 10, angle: 0 }), photo(2, { x: 20, y: 20, angle: 90 })]);
        expect(thumb(1)).toHaveAttribute('aria-current', 'true');
        expect(screen.getByText('On the plan')).toBeInTheDocument();
    });

    it('draws no plan until its image size is known, then fits it to the stage', () => {
        setup([photo(1)]);
        expect(screen.queryByAltText('Floor plan')).toBeNull();
        const plan = loadPlan(500, 400);
        // min((1000-32)/500, (800-32)/400) = 1.92 → 960 × 768
        expect(plan.style.width).toBe('960px');
        expect(plan.style.height).toBe('768px');
    });

    it('turn and remove are disabled for a photo not on the plan', () => {
        setup([photo(1)]);
        expect(screen.getByRole('button', { name: 'Turn left' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Turn right' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Remove' })).toBeDisabled();
    });

    it('shows no floor tabs for a single floor', () => {
        setup([photo(1)]);
        expect(screen.queryByRole('navigation', { name: 'Floors' })).toBeNull();
    });
});

describe('FloorPlanPhotoPlacer — placing and aiming', () => {
    it('a tap places the selected photo, a drag aims it, and the next unplaced one is selected', () => {
        const { onSave } = setup([photo(1), photo(2), photo(3, { x: 5, y: 5, angle: 0 })]);
        const plan = loadPlan();
        down(plan, 250, 250);
        // Aim straight right of (250,250): 90°.
        move(plan, 400, 250);
        up(plan);
        expect(thumb(2)).toHaveAttribute('aria-current', 'true');
        expect(screen.getByText('2 of 3 placed')).toBeInTheDocument();
        const spots = save(onSave);
        expect(spots[0]).toEqual({ x: 25, y: 50, angle: 90 });
        expect(spots[1]).toBeUndefined();
        expect(spots[2]).toEqual({ x: 5, y: 5, angle: 0 });
    });

    it('ignores a pointer too close to the camera to tell a direction', () => {
        const { onSave } = setup([photo(1)]);
        const plan = loadPlan();
        down(plan, 500, 250);
        move(plan, 505, 255);
        up(plan);
        expect(save(onSave)[0]).toEqual({ x: 50, y: 50, angle: 0 });
    });

    it('clamps a tap outside the plan to its edge', () => {
        const { onSave } = setup([photo(1)]);
        const plan = loadPlan();
        down(plan, 1200, -40);
        up(plan);
        expect(save(onSave)[0]).toMatchObject({ x: 100, y: 0 });
    });

    it('ignores a right-click on the plan', () => {
        const { onSave } = setup([photo(1)]);
        const plan = loadPlan();
        down(plan, 100, 100, { button: 2 });
        up(plan);
        expect(save(onSave)[0]).toBeUndefined();
    });

    it('re-placing a photo keeps its angle and stays on it', () => {
        const { onSave } = setup([photo(1, { x: 10, y: 10, angle: 135 }), photo(2, { x: 1, y: 1, angle: 0 })]);
        const plan = loadPlan();
        down(plan, 800, 100);
        up(plan);
        expect(thumb(1)).toHaveAttribute('aria-current', 'true');
        expect(save(onSave)[0]).toEqual({ x: 80, y: 20, angle: 135 });
    });

    it('dragging a camera moves it and selects its photo', () => {
        const { onSave } = setup([photo(1, { x: 10, y: 10, angle: 45 }), photo(2)]);
        const plan = loadPlan();
        const cam = screen.getByRole('button', { name: 'Move camera for photo 1' });
        down(cam, 100, 50);
        expect(thumb(1)).toHaveAttribute('aria-current', 'true');
        move(plan, 600, 100);
        up(plan);
        // A move hands over to nobody.
        expect(thumb(1)).toHaveAttribute('aria-current', 'true');
        expect(save(onSave)[0]).toEqual({ x: 60, y: 20, angle: 45 });
    });

    it('the aim handle sits 44px out along the angle and turns the camera', () => {
        const { onSave } = setup([photo(1, { x: 50, y: 50, angle: 90 })]);
        const plan = loadPlan();
        const handle = screen.getByRole('button', { name: 'Turn camera' });
        expect(handle.style.left).toBe('calc(50% + 44px)');
        expect(handle.style.top).toMatch(/^calc\(50% \+ -?0(\.\d+)?(e-\d+)?px\)$/);
        down(handle, 544, 250);
        // Straight down from the camera at (500,250): 180°.
        move(plan, 500, 400);
        up(plan);
        expect(save(onSave)[0]).toEqual({ x: 50, y: 50, angle: 180 });
    });

    it('turn left / right step 45° and wrap; remove takes it off the plan', () => {
        const { onSave } = setup([photo(1, { x: 50, y: 50, angle: 0 })]);
        loadPlan();
        fireEvent.click(screen.getByRole('button', { name: 'Turn left' }));
        fireEvent.click(screen.getByRole('button', { name: 'Turn left' }));
        fireEvent.click(screen.getByRole('button', { name: 'Turn right' }));
        expect(save(onSave)[0]).toEqual({ x: 50, y: 50, angle: 315 });
        fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
        expect(screen.getByText('Not placed yet')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));
        expect(onSave.mock.calls[1][0][0]).toBeUndefined();
    });
});

describe('FloorPlanPhotoPlacer — floors', () => {
    const floors = [
        { url: 'https://img.example/plan1.jpg', label: 'Floor 1' },
        { url: 'https://img.example/plan2.jpg', label: 'Floor 2' },
    ];

    it('starts on the floor of the first unplaced photo and counts cameras per floor', () => {
        setup([photo(1, { x: 1, y: 1, angle: 0, floor: 1 }), photo(2, { x: 2, y: 2, angle: 0, floor: 1 }), photo(3)], floors);
        const tabs = screen.getByRole('navigation', { name: 'Floors' });
        const [f1, f2] = Array.from(tabs.querySelectorAll('button'));
        expect(f1).toHaveAttribute('aria-pressed', 'true');
        expect(f1).toHaveTextContent('Floor 10');
        expect(f2).toHaveTextContent('Floor 22');
    });

    it('a photo placed on another floor is not drawn here and reads “On Floor 2”', () => {
        setup([photo(1, { x: 1, y: 1, angle: 0, floor: 1 }), photo(2)], floors);
        loadPlan();
        expect(screen.queryByRole('button', { name: 'Move camera for photo 1' })).toBeNull();
        // Selecting it switches the plan to its floor.
        fireEvent.click(thumb(1));
        expect(screen.getByRole('button', { name: /Floor 2/ })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByText('On the plan')).toBeInTheDocument();
        // Back to floor 1 by tab: still selected, but not on this floor.
        fireEvent.click(screen.getByRole('button', { name: /Floor 1/ }));
        expect(screen.getByText('On Floor 2')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Turn left' })).toBeDisabled();
    });

    it('placing on the second floor saves floor: 1; the first floor saves no floor', () => {
        const { onSave } = setup([photo(1), photo(2)], floors);
        fireEvent.click(screen.getByRole('button', { name: /Floor 2/ }));
        let plan = loadPlan();
        down(plan, 100, 100);
        up(plan);
        expect(thumb(2)).toHaveAttribute('aria-current', 'true');
        fireEvent.click(screen.getByRole('button', { name: /Floor 1/ }));
        plan = loadPlan();
        down(plan, 200, 200);
        up(plan);
        const spots = save(onSave);
        expect(spots[0]).toEqual({ x: 10, y: 20, angle: 0, floor: 1 });
        expect(spots[1]).toEqual({ x: 20, y: 40, angle: 0 });
        expect(spots[1]).not.toHaveProperty('floor');
    });

    it('moving a photo from another floor onto this one counts as fresh and hands over', () => {
        const { onSave } = setup([photo(1, { x: 1, y: 1, angle: 30, floor: 1 }), photo(2)], floors);
        fireEvent.click(thumb(1));
        fireEvent.click(screen.getByRole('button', { name: /Floor 1/ }));
        const plan = loadPlan();
        down(plan, 500, 250);
        up(plan);
        expect(thumb(2)).toHaveAttribute('aria-current', 'true');
        expect(save(onSave)[0]).toEqual({ x: 50, y: 50, angle: 30 });
    });
});

describe('FloorPlanPhotoPlacer — save and close', () => {
    it('Save emits the spots then closes; Cancel only closes', () => {
        const { onSave, onClose } = setup([photo(1)]);
        fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
        expect(onSave).not.toHaveBeenCalled();
        expect(onClose).toHaveBeenCalledTimes(1);
        act(() => { fireEvent.click(screen.getByRole('button', { name: 'Save' })); });
        expect(onSave).toHaveBeenCalledWith([undefined]);
        expect(onClose).toHaveBeenCalledTimes(2);
    });

    it('thumbnails show a check for placed photos and the number otherwise', () => {
        setup([photo(1, { x: 1, y: 1, angle: 0 }), photo(2)]);
        expect(thumb(1).querySelector('span')).not.toHaveTextContent('1');
        expect(thumb(2).querySelector('span')).toHaveTextContent('2');
    });
});
