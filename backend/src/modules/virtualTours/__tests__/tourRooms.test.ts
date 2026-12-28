import { panoramaProblem, parseRoomLabel, parseTourRooms, placesRooms, publicTourRooms, type TourRoom } from '../domain/tourRooms';

const room = (id: string, extra: Partial<TourRoom> = {}): TourRoom => ({ id, kind: 'kitchen', url: `https://cdn/${id}.jpg`, publicId: `key-${id}`, width: 4096, height: 2048, ...extra });

describe('panoramaProblem', () => {
  it('accepts a whole sphere and refuses other shapes and small pictures', () => {
    expect(panoramaProblem(5760, 2880)).toBeNull();
    expect(panoramaProblem(4000, 3000)).toBe('PANORAMA_SHAPE');
    expect(panoramaProblem(1600, 800)).toBe('PANORAMA_SMALL');
    expect(panoramaProblem(0, 0)).toBe('PANORAMA_SHAPE');
  });
});

describe('parseRoomLabel', () => {
  it('trims the name and leaves an empty one out', () => {
    expect(parseRoomLabel('bedroom', '  Master  ')).toEqual({ ok: true, value: { kind: 'bedroom', name: 'Master' } });
    expect(parseRoomLabel('bedroom', ' ')).toEqual({ ok: true, value: { kind: 'bedroom' } });
  });
  it('refuses an unknown room and a name that is too long', () => {
    expect(parseRoomLabel('dungeon', '')).toEqual({ ok: false, field: 'kind' });
    expect(parseRoomLabel('bedroom', 'x'.repeat(41))).toEqual({ ok: false, field: 'name' });
  });
});

describe('parseTourRooms', () => {
  const current = [room('a'), room('b')];
  it('takes the new order, labels and places, and keeps the pictures', () => {
    const body = [
      { id: 'b', kind: 'bedroom', spot: { x: 10, y: 20, angle: 360 }, url: 'https://evil/x.jpg' },
      { id: 'a', kind: 'kitchen', spot: null },
    ];
    expect(parseTourRooms(body, current)).toEqual({ ok: true, value: [room('b', { kind: 'bedroom', spot: { x: 10, y: 20, angle: 0 } }), room('a')] });
  });
  it.each([
    ['a missing room', [{ id: 'a', kind: 'kitchen' }], 'rooms'],
    ['a room twice', [{ id: 'a', kind: 'kitchen' }, { id: 'a', kind: 'kitchen' }], 'rooms'],
    ['not a list', 'a', 'rooms'],
    ['a place outside the plan', [{ id: 'a', kind: 'kitchen', spot: { x: 101, y: 0, angle: 0 } }, { id: 'b', kind: 'kitchen' }], 'spot'],
  ])('refuses %s', (_name, body, field) => {
    expect(parseTourRooms(body, current)).toEqual({ ok: false, field });
  });
});

describe('placesRooms', () => {
  it('is true only for a new place', () => {
    const placed = room('a', { spot: { x: 1, y: 2, angle: 3 } });
    expect(placesRooms([placed], [placed])).toBe(false);
    expect(placesRooms([placed], [room('a')])).toBe(false);
    expect(placesRooms([room('a')], [placed])).toBe(true);
  });
});

it('never hands out storage keys', () => {
  expect(JSON.stringify(publicTourRooms([room('a')]))).not.toContain('key-a');
  expect(publicTourRooms(undefined)).toEqual([]);
});
