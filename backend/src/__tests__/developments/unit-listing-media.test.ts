import { listingCover, listingPhotoSpot, listingPlans } from '../../services/developments/unitListingMedia';

describe('unit listing media', () => {
  it('takes the listing cover, else its first photo', () => {
    expect(listingCover({ imageUrl: 'cover', images: [{ url: 'a' }] })).toBe('cover');
    expect(listingCover({ images: [{ url: '' }, { url: 'a' }] })).toBe('a');
    expect(listingCover({})).toBeUndefined();
    expect(listingCover(undefined)).toBeUndefined();
  });

  it('takes every floor of the listing plan, else its single plan', () => {
    expect(listingPlans({ floorplans: [{ url: 'f1', label: 'Floor 1' }, { url: '' }, { url: 'f2' }], floorplanUrl: 'f1' })).toEqual([
      { url: 'f1', label: 'Floor 1' },
      { url: 'f2' },
    ]);
    expect(listingPlans({ floorplanUrl: 'only' })).toEqual([{ url: 'only' }]);
    expect(listingPlans({})).toEqual([]);
  });

  it('keeps only a well-formed photo spot', () => {
    expect(listingPhotoSpot({ x: 10, y: 20, angle: 90 })).toEqual({ x: 10, y: 20, angle: 90 });
    expect(listingPhotoSpot({ x: 10, y: 20, angle: 90, floor: 2 })).toEqual({ x: 10, y: 20, angle: 90, floor: 2 });
    expect(listingPhotoSpot({ x: '10', y: 20, angle: 90 })).toBeUndefined();
    expect(listingPhotoSpot(null)).toBeUndefined();
  });
});
