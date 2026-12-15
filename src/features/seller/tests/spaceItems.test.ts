import { describe, it, expect } from 'vitest';
import { initialListingData, type ListingData } from '../components/ListingFormHelpers';
import {
  MAX_SPACE_ITEMS, addRow, removeRow, rowsAfterToggle, rowsForKind, spaceFormItemsFrom,
  spaceItemsPayload, spaceKindsForType, updateRow, withKindRows, type SpaceFormItem,
} from '../domain/spaceItems';

const terrace = (name = '', area = 0): SpaceFormItem => ({ kind: 'terrace', name, area });
const form = (over: Partial<ListingData>): ListingData => ({ ...initialListingData, ...over });

describe('rowsForKind', () => {
  it('opens a listing saved with only a count as that many unnamed rows sharing the area', () => {
    expect(rowsForKind([], 'terrace', 2, 30)).toEqual([terrace('', 15), terrace('', 15)]);
  });

  it('keeps named rows and pads or cuts them to the count', () => {
    expect(rowsForKind([terrace('Rooftop', 20)], 'terrace', 2, 20)).toEqual([terrace('Rooftop', 20), terrace()]);
    expect(rowsForKind([terrace('A'), terrace('B')], 'terrace', 1, 0)).toEqual([terrace('A')]);
  });

  it('reads no rows from a zero or unusable count', () => {
    expect(rowsForKind([terrace('A')], 'terrace', 0, 0)).toEqual([]);
    expect(rowsForKind([], 'terrace', Number.NaN, 10)).toEqual([]);
  });
});

describe('withKindRows', () => {
  it('replaces the kind\'s rows and derives its count and total area', () => {
    const values = form({ spaceItems: [terrace('Old'), { kind: 'balcony', name: 'Kept', area: 4 }] });
    const next = withKindRows(values, 'terrace', [terrace('Rooftop', 20.25), terrace('', 9.5)]);
    expect(next.terraces).toBe(2);
    expect(next.terraceArea).toBe(29.75);
    expect(next.spaceItems).toEqual([{ kind: 'balcony', name: 'Kept', area: 4 }, terrace('Rooftop', 20.25), terrace('', 9.5)]);
  });

  it('writes parking into the form\'s parking fields', () => {
    const next = withKindRows(form({}), 'parking', [{ kind: 'parking', name: 'Garage', area: 18 }]);
    expect(next.parking_spots).toBe(1);
    expect(next.parkingArea).toBe(18);
  });
});

describe('row editing', () => {
  it('adds rows up to the kind\'s limit and no further', () => {
    const full = Array.from({ length: MAX_SPACE_ITEMS.terrace }, () => terrace());
    expect(addRow([], 'terrace')).toEqual([terrace()]);
    expect(addRow(full, 'terrace')).toHaveLength(MAX_SPACE_ITEMS.terrace);
  });

  it('removes and updates the row at an index', () => {
    const rows = [terrace('A'), terrace('B'), terrace('C')];
    expect(removeRow(rows, 1)).toEqual([terrace('A'), terrace('C')]);
    expect(updateRow(rows, 2, { name: 'Garden', area: 12 })[2]).toEqual(terrace('Garden', 12));
  });

  it('starts with one row when switched on, keeps existing rows, clears them when off', () => {
    expect(rowsAfterToggle([], 'terrace', true)).toEqual([terrace()]);
    expect(rowsAfterToggle([terrace('A')], 'terrace', true)).toEqual([terrace('A')]);
    expect(rowsAfterToggle([terrace('A')], 'terrace', false)).toEqual([]);
  });
});

describe('spaceFormItemsFrom', () => {
  it('reads saved items, skipping unknown kinds', () => {
    expect(spaceFormItemsFrom({ spaceItems: [{ kind: 'terrace', name: 'Rooftop', area: 30 }, { kind: 'pool' }, { kind: 'parking' }] }))
      .toEqual([terrace('Rooftop', 30), { kind: 'parking', name: '', area: 0 }]);
    expect(spaceFormItemsFrom(undefined)).toEqual([]);
  });
});

describe('spaceItemsPayload', () => {
  it('sends trimmed names and areas for the listing\'s kinds, matched to their counts', () => {
    const values = form({ terraces: 2, terraceArea: 0, balconies: 1, spaceItems: [terrace('  Rooftop ', 20)] });
    expect(spaceItemsPayload(values, ['balcony', 'terrace'])).toEqual([
      { kind: 'balcony' },
      { kind: 'terrace', name: 'Rooftop', area: 20 },
      { kind: 'terrace' },
    ]);
  });

  it('leaves out kinds the listing does not have', () => {
    const values = form({ terraces: 1, spaceItems: [terrace('Rooftop')] });
    expect(spaceItemsPayload(values, ['balcony'])).toEqual([]);
  });
});

describe('spaceKindsForType', () => {
  it('lists parking for homes and premises, not for a parking listing or land', () => {
    expect(spaceKindsForType('apartment')).toEqual(['balcony', 'terrace', 'basement', 'parking']);
    expect(spaceKindsForType('commercial')).toEqual(['terrace', 'basement', 'parking']);
    expect(spaceKindsForType('parking')).toEqual([]);
    expect(spaceKindsForType('land')).toEqual([]);
  });
});
