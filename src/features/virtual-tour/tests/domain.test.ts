import { describe, expect, it } from 'vitest';
import { needsShrinking, panoramaSizeProblem, panoramaTypeOk } from '../domain/panoramaFile';
import { clampLook, degreesPerPixel, horizontalFov, projectDirection, signedAngle } from '../domain/sphere';
import { guessRoomKind, hasTour, roomLabels, tourRoomCount, type TourRoom } from '../domain/tourRooms';
import { doorways, enterRoom } from '../domain/walking';

const room = (id: string, spot?: TourRoom['spot'], more: Partial<TourRoom> = {}): TourRoom => ({ id, kind: 'bedroom', url: `${id}.jpg`, width: 4096, height: 2048, spot, ...more });

describe('sphere', () => {
  const look = { heading: 90, pitch: 0, fov: 90 };
  it('shows what one looks at in the middle, and what is to its right on the right', () => {
    expect(projectDirection(90, 0, look, 1000, 500)).toEqual({ x: 500, y: 250 });
    const right = projectDirection(110, -10, look, 1000, 500)!;
    expect(right.x).toBeGreaterThan(500);
    expect(right.y).toBeGreaterThan(250);
    // Half the angle seen: the edge of the screen.
    expect(projectDirection(134.9, 0, look, 1000, 500)!.x).toBeGreaterThan(995);
  });
  it('shows nothing that is behind or outside', () => {
    expect(projectDirection(270, 0, look, 1000, 500)).toBeNull();
    expect(projectDirection(140, 0, look, 1000, 500)).toBeNull();
  });
  it('follows the look up and down', () => {
    const p = projectDirection(90, -30, { ...look, pitch: -30 }, 1000, 500)!;
    expect(p.x).toBeCloseTo(500);
    expect(p.y).toBeCloseTo(250);
  });
  it('sees less from side to side on a tall screen', () => {
    expect(horizontalFov(90, 1000, 500)).toBeCloseTo(90);
    expect(horizontalFov(90, 500, 1000)).toBeCloseTo(53.13, 1);
    expect(degreesPerPixel(90, 1000, 500)).toBeCloseTo(0.1146, 3);
  });
  it('keeps the look within bounds', () => {
    expect(clampLook({ heading: -10, pitch: 100, fov: 10 })).toEqual({ heading: 350, pitch: 85, fov: 40 });
    expect(signedAngle(350)).toBe(-10);
  });
});

describe('doorways', () => {
  it('point to the other rooms, on the plan as it is drawn', () => {
    const here = room('a', { x: 50, y: 50, angle: 0 });
    const doors = doorways([here, room('up', { x: 50, y: 10, angle: 0 }), room('right', { x: 90, y: 50, angle: 0 }), room('nowhere')], here, 2);
    // The plan is twice as wide as high, so 40% to the right is twice as far as 40% up.
    expect(doors.map((d) => [d.roomId, d.heading])).toEqual([['up', 0], ['right', 90]]);
    expect(doors[0].pitch).toBeLessThan(doors[1].pitch);
  });
  it('keep only the nearer of two in the same direction; none from a room off the plan', () => {
    const here = room('a', { x: 10, y: 50, angle: 0 });
    expect(doorways([here, room('far', { x: 90, y: 50, angle: 0 }), room('near', { x: 40, y: 50, angle: 0 })], here, 1).map((d) => d.roomId)).toEqual(['near']);
    expect(doorways([here, room('b')], room('b'), 1)).toEqual([]);
  });
});

describe('enterRoom', () => {
  const spot = { x: 1, y: 1, angle: 200 };
  it('keeps facing the same way between rooms on the plan', () => {
    expect(enterRoom({ heading: 30 }, { spot }, { spot: { ...spot, angle: 90 } })).toEqual({ heading: 30, center: 90, shift: 0 });
  });
  it('opens the first room, and one off the plan, on the middle of its picture', () => {
    expect(enterRoom({ heading: 0 }, undefined, { spot })).toMatchObject({ heading: 200, center: 200 });
    expect(enterRoom({ heading: 30 }, { spot }, {})).toEqual({ heading: 30, center: 30, shift: 0 });
  });
  it('turns the room being left along, coming back onto the plan', () => {
    // Left facing 30° with its middle at 30°: after the turn both are 170° further, so the picture stands still.
    expect(enterRoom({ heading: 30 }, {}, { spot })).toEqual({ heading: 200, center: 200, shift: 170 });
  });
});

describe('rooms', () => {
  it('are called by their own name, else by kind, numbered when there are several', () => {
    const rooms = [{ kind: 'bedroom' as const }, { kind: 'kitchen' as const }, { kind: 'bedroom' as const }, { kind: 'bedroom' as const, name: 'Kids' }, { kind: 'other' as const }];
    expect(roomLabels(rooms, (k) => k.toUpperCase(), (n) => `Room ${n}`)).toEqual(['BEDROOM 1', 'KITCHEN', 'BEDROOM 2', 'Kids', 'Room 5']);
  });
  it('are guessed from the file’s name', () => {
    expect(['Living-Room_01.jpg', 'bedroom2.png', 'kids bedroom.jpg', 'WC.jpg', 'spavaca_soba.jpg', 'PANO_20260101.jpg'].map(guessRoomKind)).toEqual(['living_room', 'bedroom', 'kids_room', 'wc', 'bedroom', 'other']);
  });
  it('make a tour, like a link does', () => {
    expect([{}, { virtualTourUrl: 'https://t' }, { tourRoomCount: 2 }, { tourRooms: [] }].map(hasTour)).toEqual([false, true, true, false]);
    expect(tourRoomCount({ tourRooms: [room('a')], tourRoomCount: 4 })).toBe(1);
  });
});

it('panoramas are twice as wide as high and large enough; oversized ones are made smaller', () => {
  expect(panoramaSizeProblem(4096, 2048)).toBeNull();
  expect(panoramaSizeProblem(4000, 3000)).toBe('shape');
  expect(panoramaSizeProblem(1024, 512)).toBe('small');
  expect(panoramaTypeOk('image/heic')).toBe(false);
  expect([needsShrinking(11000, 1), needsShrinking(5760, 1), needsShrinking(4096, 30 * 1024 * 1024)]).toEqual([true, false, true]);
});
