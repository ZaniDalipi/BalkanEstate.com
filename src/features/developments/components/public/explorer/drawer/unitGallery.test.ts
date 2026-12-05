import { describe, it, expect } from 'vitest';
import { hasUnitMedia, planViewerPhotos, unitGallery, unitPhotos } from './unitGallery';

describe('unitGallery', () => {
  it('shows the unit gallery first, then every photo of its linked listing, each once', () => {
    expect(unitGallery({ gallery: [{ url: 'a' }] }, { id: 'l', images: [{ url: 'x' }, { url: 'a' }] })).toEqual(['a', 'x']);
    const many = Array.from({ length: 17 }, (_, i) => ({ url: `p${i}` }));
    expect(unitGallery({ gallery: [{ url: 'own' }] }, { id: 'l', images: many })).toHaveLength(18);
  });
  it('falls back to the primary listing photos, then its cover', () => {
    expect(unitGallery({ gallery: [] }, { id: 'l', images: [{ url: 'x' }] })).toEqual(['x']);
    expect(unitGallery({}, { id: 'l', images: [], imageUrl: 'cover' })).toEqual(['cover']);
    expect(unitGallery({}, undefined)).toEqual([]);
  });
});

describe('unitPhotos', () => {
  it('keeps the listing’s room tags so the showcase can label each photo', () => {
    expect(unitPhotos({}, { id: 'l', images: [{ url: 'x', tag: 'kitchen' }, { url: 'y' }] })).toEqual([{ url: 'x', tag: 'kitchen' }, { url: 'y' }]);
    expect(unitPhotos({ gallery: [{ url: 'a' }] }, { id: 'l', images: [{ url: 'x', tag: 'kitchen' }] })).toEqual([{ url: 'a' }, { url: 'x', tag: 'kitchen' }]);
  });
  it('keeps a listing photo\'s place on the plan only when the plan shown is the listing\'s', () => {
    const spot = { x: 1, y: 2, angle: 0 };
    const listing = { id: 'l', images: [{ url: 'x', floorplanSpot: spot }] };
    expect(unitPhotos({ floorplanSource: 'listing' }, listing)).toEqual([{ url: 'x', floorplanSpot: spot }]);
    expect(unitPhotos({ floorplanSource: 'unit' }, listing)).toEqual([{ url: 'x' }]);
  });
});

describe('hasUnitMedia', () => {
  it('is true with a plan or any photo, false with neither', () => {
    expect(hasUnitMedia({ floorplan: { url: 'p' } })).toBe(true);
    expect(hasUnitMedia({}, { id: 'l', images: [], imageUrl: 'cover' })).toBe(true);
    expect(hasUnitMedia({ floorplan: { url: '' }, gallery: [{ url: '' }] }, { id: 'l', images: [] })).toBe(false);
  });
});

describe('planViewerPhotos', () => {
  const spot = { x: 10, y: 20, angle: 90 };
  it('keeps each own photo\'s floor plan spot', () => {
    expect(unitPhotos({ gallery: [{ url: 'a', floorplanSpot: spot }, { url: 'b' }] })).toEqual([{ url: 'a', floorplanSpot: spot }, { url: 'b' }]);
  });
  it('gives the viewer every photo once any is placed', () => {
    expect(planViewerPhotos([{ url: 'a', floorplanSpot: spot }, { url: 'b' }])).toEqual([
      { url: 'a', tag: 'other', floorplanSpot: spot },
      { url: 'b', tag: 'other' },
    ]);
  });
  it('is undefined when no photo is on the plan', () => {
    expect(planViewerPhotos([{ url: 'a' }])).toBeUndefined();
  });
});
