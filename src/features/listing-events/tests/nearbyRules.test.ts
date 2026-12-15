import { describe, expect, it } from 'vitest';
import { nearbyEventKey, pickNearbyEvent, roundPosition } from '../domain/nearbyRules';

const now = new Date('2026-12-07T10:00:00Z');
const inHours = (h: number) => new Date(now.getTime() + h * 3_600_000).toISOString();

describe('nearby rules', () => {
  it('rounds the position to about 1 km before it leaves the device', () => {
    expect(roundPosition({ lat: 42.28456, lng: 18.84123 })).toEqual({ lat: 42.28, lng: 18.84 });
  });

  it('picks the nearest listing with an event still on, skipping ones already shown', () => {
    const past = { id: 'past', nextOpenHouse: { startsAt: inHours(-5), endsAt: inHours(-3) } };
    const near = { id: 'near', nextOpenHouse: { startsAt: inHours(24), endsAt: inHours(26) } };
    const auction = { id: 'auction', auction: { startsAt: inHours(72), mode: 'online' as const } };
    const list = [past, near, auction];

    const first = pickNearbyEvent(list, new Set(), now);
    expect(first?.listing.id).toBe('near');
    expect(first?.event.kind).toBe('openHouse');

    const second = pickNearbyEvent(list, new Set([first!.key]), now);
    expect(second?.listing.id).toBe('auction');
    expect(second?.key).toBe(nearbyEventKey('auction', second!.event));

    expect(pickNearbyEvent(list, new Set([first!.key, second!.key]), now)).toBeNull();
  });

  it('asks again when the same home plans a new date', () => {
    const before = { id: 'h', nextOpenHouse: { startsAt: inHours(24), endsAt: inHours(26) } };
    const seen = new Set([pickNearbyEvent([before], new Set(), now)!.key]);
    const moved = { id: 'h', nextOpenHouse: { startsAt: inHours(48), endsAt: inHours(50) } };
    expect(pickNearbyEvent([moved], seen, now)?.listing.id).toBe('h');
  });
});
