process.env.SKIP_TEST_DB = 'true';

import { listingAreas, plotFromText } from '../../services/listingAttributes/listingAreas';
import { firstUrlIn } from '../../services/listingAttributes/joinedValues';
import { resolvePropertyType } from '../../services/listingNormalizerService';

describe('listingAreas: a feed\'s size and plot, where the listing type keeps them', () => {
  it('gives a house its land and building area', () => {
    expect(listingAreas('house', 100, 3438)).toEqual({ sqft: 100, landArea: 3438, buildingArea: 100 });
  });

  it('gives a plot of land its one area, from the plot when no size is given', () => {
    expect(listingAreas('land', null, 25572)).toEqual({ sqft: 25572 });
    expect(listingAreas('land', 620, 620)).toEqual({ sqft: 620 });
  });

  it('keeps an apartment or commercial space to its floor area', () => {
    expect(listingAreas('apartment', 89, 158)).toEqual({ sqft: 89 });
    expect(listingAreas('commercial', 57, undefined)).toEqual({ sqft: 57 });
  });

  it('drops areas that are not measurements', () => {
    expect(listingAreas('house', 0, -5)).toEqual({ sqft: undefined });
    expect(listingAreas('villa', 120, 5_000_000)).toEqual({ sqft: 120, buildingArea: 120 });
  });
});

describe('plotFromText', () => {
  it.each([
    ['Vikendica | 71 m2 | 2860 m2 zemljište | Branjin Vrh', 2860],
    ['Visoka prizemnica | 1.406 m2 zemljište | Bijela Loza', 1406],
    ['House 120 m² with 500 m2 plot', 500],
  ])('%s → %i', (text, plot) => {
    expect(plotFromText(text)).toBe(plot);
  });

  it('ignores a floor area', () => {
    expect(plotFromText('Četverosobni stan | 83 m2 | 1. kat')).toBeUndefined();
  });
});

describe('firstUrlIn', () => {
  it('reads a link inside a serialized WordPress option', () => {
    expect(firstUrlIn('a:1:{i:0;a:1:{s:23:"inspiry_video_group_url";s:28:"https://youtu.be/z87lcdaLQZQ";}}'))
      .toBe('https://youtu.be/z87lcdaLQZQ');
    expect(firstUrlIn('')).toBeUndefined();
  });
});

describe('commercial property types', () => {
  it.each(['Poslovni prostori', 'Poslovni prostori>Uredi', 'Poslovni lokal', 'Office'])('%s → commercial', (type) => {
    expect(resolvePropertyType({ propertyType: type })).toBe('commercial');
  });
});
