import { describe, it, expect } from 'vitest';
import {
  MAX_SPACE_NAME_LENGTH, attributesShownBySpaceGroups, groupSpaceItems, readSpaceItems, spaceItemName,
} from '@/shared/property/spaceItems';
import { copyTypeAttributes } from '@/shared/property/typeAttributes';
import { validateSpaceItem } from '@/shared/utils/validation';

describe('readSpaceItems', () => {
  it('keeps recognisable items, trims names and drops empty values', () => {
    expect(readSpaceItems([
      { kind: 'terrace', name: ' Rooftop ', area: 30 },
      { kind: 'balcony', name: '', area: 0 },
      { kind: 'pool' },
      null,
    ])).toEqual([{ kind: 'terrace', name: 'Rooftop', area: 30 }, { kind: 'balcony' }]);
    expect(readSpaceItems('nope')).toEqual([]);
  });
});

describe('spaceItemName', () => {
  const numbered = (n: number) => `Terrace ${n}`;
  it('uses the seller\'s name, or numbers it within its kind', () => {
    expect(spaceItemName({ name: 'Rooftop' }, 0, numbered)).toBe('Rooftop');
    expect(spaceItemName({ name: '  ' }, 1, numbered)).toBe('Terrace 2');
    expect(spaceItemName({}, 2, numbered)).toBe('Terrace 3');
  });
});

describe('validateSpaceItem', () => {
  it('accepts an unnamed, unsized space and a named one', () => {
    expect(validateSpaceItem({ name: '', area: 0 }).isValid).toBe(true);
    expect(validateSpaceItem({ name: 'Garden side', area: 12.5 }).isValid).toBe(true);
  });

  it('turns down a name that is too long or carries markup, and an impossible area', () => {
    expect(validateSpaceItem({ name: 'x'.repeat(MAX_SPACE_NAME_LENGTH + 1) }).code).toBe('nameTooLong');
    expect(validateSpaceItem({ name: '<script>' }).code).toBe('nameInvalid');
    expect(validateSpaceItem({ area: -2 }).code).toBe('areaInvalid');
    expect(validateSpaceItem({ area: 5000 }).code).toBe('areaInvalid');
  });
});

describe('copyTypeAttributes', () => {
  it('carries the named spaces along with the counts', () => {
    const items = [{ kind: 'terrace', name: 'Rooftop' }];
    expect(copyTypeAttributes({ terraces: 1, spaceItems: items })).toMatchObject({ terraces: 1, spaceItems: items });
  });
});

describe('groupSpaceItems', () => {
  it('groups by kind in display order with each group\'s total area', () => {
    const groups = groupSpaceItems([
      { kind: 'parking', area: 6 },
      { kind: 'balcony', area: 10 },
      { kind: 'balcony', area: 5.255 },
    ]);
    expect(groups.map(({ kind, items, totalArea }) => [kind, items.length, totalArea])).toEqual([
      ['balcony', 2, 15.26],
      ['parking', 1, 6],
    ]);
  });
});

describe('attributesShownBySpaceGroups', () => {
  it('names the counts and areas the cards give, so the grid can leave them out', () => {
    expect(attributesShownBySpaceGroups([{ kind: 'terrace', name: 'Up', area: 12 }, { kind: 'parking', name: 'Front' }]))
      .toEqual(new Set(['terraces', 'terraceArea', 'parking']));
  });

  it('hides nothing when no card is shown', () => {
    expect(attributesShownBySpaceGroups([{ kind: 'balcony' }])).toEqual(new Set());
    expect(attributesShownBySpaceGroups(undefined)).toEqual(new Set());
  });
});
