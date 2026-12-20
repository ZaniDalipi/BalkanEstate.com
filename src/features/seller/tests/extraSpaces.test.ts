import { describe, it, expect } from 'vitest';
import {
  EMPTY_EXTRA_SPACES,
  EXTRA_SPACE_FIELDS,
  balconyFlag,
  countAfterToggle,
  extraSpacesFrom,
  pickExtraSpaces,
  spacesForType,
  toggleSpace,
} from '../domain/extraSpaces';

const ids = (type: string) => spacesForType(type).map((space) => space.id);

describe('which spaces each type is asked about', () => {
  it.each(['house', 'apartment', 'villa', 'luxury-villa', 'other'])('asks a %s about balcony, terrace and basement', (type) => {
    expect(ids(type)).toEqual(['balcony', 'terrace', 'basement']);
  });

  it('asks business premises about terrace and basement, not balconies', () => {
    expect(ids('commercial')).toEqual(['terrace', 'basement']);
  });

  it('asks a parking space or a plot of land about none of them', () => {
    expect(ids('parking')).toEqual([]);
    expect(ids('land')).toEqual([]);
  });
});

describe('extraSpacesFrom', () => {
  it('reads a saved listing, treating missing values as none', () => {
    expect(extraSpacesFrom({ terraces: 1, terraceArea: 24.5 })).toEqual({
      ...EMPTY_EXTRA_SPACES, terraces: 1, terraceArea: 24.5,
    });
  });

  it('reads junk as none rather than passing it on', () => {
    const read = extraSpacesFrom({ balconies: -2, basementArea: 'lots', hallways: Number.NaN, parkingArea: '18' });
    expect(read).toEqual({ ...EMPTY_EXTRA_SPACES, parkingArea: 18 });
  });

  it('copies nothing outside the group', () => {
    expect(Object.keys(extraSpacesFrom({ beds: 3 }))).toEqual([...EXTRA_SPACE_FIELDS]);
  });

  it('copies nothing from no listing at all', () => {
    expect(extraSpacesFrom(undefined)).toEqual(EMPTY_EXTRA_SPACES);
  });
});

describe('pickExtraSpaces', () => {
  it('keeps a bad value as entered so validation can name it', () => {
    expect(pickExtraSpaces({ ...EMPTY_EXTRA_SPACES, balconies: -1 }).balconies).toBe(-1);
  });
});

describe('toggling a space', () => {
  it('starts at one when switched on', () => {
    expect(toggleSpace(true, 0, 0, 10)).toEqual({ count: 1, area: 0 });
  });

  it('keeps what was entered when switched on again', () => {
    expect(toggleSpace(true, 2, 18.5, 10)).toEqual({ count: 2, area: 18.5 });
  });

  it('clears the count and the area when switched off', () => {
    expect(toggleSpace(false, 2, 18.5, 10)).toEqual({ count: 0, area: 0 });
  });

  it('caps the count and never turns a fraction into zero', () => {
    expect(countAfterToggle(true, 99, 10)).toBe(10);
    expect(countAfterToggle(true, 0.5, 10)).toBe(1);
  });
});

describe('balconyFlag', () => {
  it('says yes when there are balconies, whatever the checklist says', () => {
    expect(balconyFlag(undefined, { balconies: 2 })).toBe(true);
    expect(balconyFlag(false, { balconies: 1 })).toBe(true);
  });

  it('keeps the checklist answer when no balconies were counted', () => {
    expect(balconyFlag(true, { balconies: 0 })).toBe(true);
    expect(balconyFlag(undefined, { balconies: 0 })).toBe(false);
  });
});
