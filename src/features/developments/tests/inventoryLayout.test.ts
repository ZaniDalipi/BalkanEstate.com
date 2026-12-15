import { describe, expect, it } from 'vitest';
import { isZone, usesZones } from '../domain/inventoryLayout';

describe('inventoryLayout', () => {
  it('uses zones for resorts and villa projects only', () => {
    expect(usesZones('resort')).toBe(true);
    expect(usesZones('villa_complex')).toBe(true);
    expect(usesZones('residential_towers')).toBe(false);
    expect(usesZones('apartment_building')).toBe(false);
    expect(usesZones(undefined)).toBe(false);
  });
  it('treats a building without a kind as an ordinary building', () => {
    expect(isZone({ kind: 'zone' })).toBe(true);
    expect(isZone({ kind: 'building' })).toBe(false);
    expect(isZone({})).toBe(false);
    expect(isZone(undefined)).toBe(false);
  });
});
