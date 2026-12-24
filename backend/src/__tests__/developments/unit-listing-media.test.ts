import { listingCover, listingPhotoSpot, listingPlans, listingUnitFacts } from '../../modules/residences/domain/unitListingMedia';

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

  it('takes the listing\'s figures, and its price only for a sale', () => {
    expect(listingUnitFacts({ listingType: 'sale', price: 250000.4, beds: 2, baths: 0, sqft: 100, netArea: 90 })).toEqual({
      beds: 2, baths: 0, area: { totalArea: 100, netArea: 90 }, price: 250000,
    });
    expect(listingUnitFacts({ listingType: 'rent', price: 900, beds: 1 })).toEqual({ beds: 1 });
    expect(listingUnitFacts({ listingType: 'sale', price: 0, sqft: 0, beds: -1 })).toEqual({});
    expect(listingUnitFacts(undefined)).toEqual({});
  });

  it('withholds the price of a sale listing "by negotiation"', () => {
    expect(listingUnitFacts({ listingType: 'sale', price: 1500000, isNegotiable: true, beds: 2 })).toEqual({ beds: 2, priceWithheld: true });
    expect(listingUnitFacts({ listingType: 'rent', price: 900, isNegotiable: true })).toEqual({});
  });
});
