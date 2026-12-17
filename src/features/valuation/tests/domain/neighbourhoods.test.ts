import { describe, it, expect } from 'vitest';
import { applyNeighbourhood, applyPin, neighbourhoodOptions } from '../../domain/neighbourhoods';
import { EMPTY_DRAFT } from '../../domain/wizard';
import { qualityLevel, rangePosition } from '../../domain/resultPresentation';

describe('neighbourhood choices', () => {
  it('keeps one entry per name, sorted, and skips entries without a centre', () => {
    const out = neighbourhoodOptions([
      { name: 'Karpoš', center: { lat: 42.0, lng: 21.39 } },
      { name: 'Centar', center: { lat: 41.996, lng: 21.433 } },
      { name: 'centar', center: { lat: 1, lng: 1 } },
      { name: 'Aerodrom', center: null },
      { name: ' ', center: { lat: 1, lng: 1 } },
    ]);
    expect(out.map((o) => o.name)).toEqual(['Centar', 'Karpoš']);
  });

  it('centres the search on the neighbourhood until the user pins the spot', () => {
    const opt = { name: 'Centar', lat: 41.996, lng: 21.433 };
    expect(applyNeighbourhood(EMPTY_DRAFT, opt)).toEqual({ neighbourhood: 'Centar', lat: 41.996, lng: 21.433, precision: 'neighbourhood' });
    expect(applyNeighbourhood(EMPTY_DRAFT, null)).toEqual({ neighbourhood: '', lat: null, lng: null, precision: 'city' });
    const pinned = { ...EMPTY_DRAFT, lat: 42, lng: 21.4, pinned: true, precision: 'exact' as const };
    expect(applyNeighbourhood(pinned, opt)).toEqual({ neighbourhood: 'Centar' });
  });

  it('a moved pin becomes the user location at street precision, keeping a more precise choice', () => {
    const fromNeighbourhood = { ...EMPTY_DRAFT, lat: 41.99, lng: 21.43, precision: 'neighbourhood' as const };
    expect(applyPin(fromNeighbourhood, 42, 21.4)).toEqual({ lat: 42, lng: 21.4, pinned: true, precision: 'street' });
    expect(applyPin({ ...fromNeighbourhood, pinned: true, precision: 'exact' }, 42, 21.4).precision).toBe('exact');
  });
});

describe('result presentation', () => {
  it('places the estimate inside its range', () => {
    expect(rangePosition(150, 100, 200)).toBe(0.5);
    expect(rangePosition(90, 100, 200)).toBe(0);
    expect(rangePosition(100, 100, 100)).toBe(0.5);
    expect(qualityLevel('strong')).toBe(3);
    expect(qualityLevel('unknown')).toBe(0);
  });
});
