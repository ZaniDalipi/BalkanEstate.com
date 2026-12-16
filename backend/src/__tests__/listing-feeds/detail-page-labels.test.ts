process.env.SKIP_TEST_DB = 'true';

import { applyLabelValue } from '../../services/listingAttributes/applyAttribute';
import { fieldForLabel } from '../../services/listingAttributes/labelMap';
import { isRegionName, placeParts } from '../../services/listingAttributes/location';
import { placeAtStartOfTitle } from '../../services/listingAttributes/geocodeListing';
import { resolveLocation } from '../../services/listingAttributes/resolveLocation';

/**
 * A listing page's own facts table, as agency sites write it in English and
 * Croatian: "Land area (m²)", "Living area m2", "Location: Istria, Sveti Petar u Šumi".
 */
describe('area labels on a listing page', () => {
  it.each([
    ['Land area (m²):', 'plotSqm'],
    ['Land', 'plotSqm'],
    ['Plot', 'plotSqm'],
    ['Size of plot', 'plotSqm'],
    ['Zemljište', 'plotSqm'],
    ['Living area m2', 'sqft'],
    ['Living space', 'sqft'],
    ['Stambena površina (m2)', 'sqft'],
    ['Total area', 'sqft'],
  ])('%s → %s', (label, field) => {
    expect(fieldForLabel(label)).toBe(field);
  });

  it('keeps the home and the land apart', () => {
    const t: Record<string, unknown> = {};
    applyLabelValue(t, 'Living area (m²)', '180 m²');
    applyLabelValue(t, 'Land area', '1.200 m2');
    expect(t).toMatchObject({ sqft: 180, plotSqm: 1200 });
  });
});

describe('a location written region first', () => {
  const url = 'https://agency.example/en/property/istria-sveti-petar-u-sumi-house-with-pool/215989/';
  const title = 'Istria, Sveti Petar u Šumi - long-term rental of a modern house with pool and jacuzzi';

  it('knows regions are not places', () => {
    expect(['Istria', 'Istra', 'Dalmacija', 'Srednja Dalmacija', 'Istarska županija', 'Osijek-Baranja County'].every(isRegionName)).toBe(true);
    expect(['Pula', 'Sveti Petar u Šumi', 'Lug'].some(isRegionName)).toBe(false);
    expect(placeParts('Istria, Sveti Petar u Šumi')).toEqual(['Sveti Petar u Šumi']);
  });

  it('files the listing under the place, not the region', () => {
    const t: Record<string, unknown> = { title };
    applyLabelValue(t, 'Location:', 'Istria, Sveti Petar u Šumi');
    expect(t).toMatchObject({ city: 'Sveti Petar u Šumi', address: 'Istria, Sveti Petar u Šumi' });
    expect(placeAtStartOfTitle(title)).toBe('Sveti Petar u Šumi');
  });

  it('puts a village the catalogue does not know under the nearest city once it is on the map', () => {
    const loc = resolveLocation({ title, city: 'Istria, Sveti Petar u Šumi', lat: 45.177, lng: 13.912 }, url);
    expect(loc.country).toBe('Croatia');
    expect(loc.city).not.toBe('Istria');
    expect(loc.address).toContain('Sveti Petar u Šumi');
  });

  it('still reads a title that starts with the place', () => {
    expect(placeAtStartOfTitle('Banjole , kuća+bazen-na moru')).toBe('Banjole');
    expect(placeAtStartOfTitle('Medulin - Ševe, poljoprivredno zemljište')).toBe('Medulin');
  });
});
