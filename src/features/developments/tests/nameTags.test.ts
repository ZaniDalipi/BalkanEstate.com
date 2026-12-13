import { describe, expect, it } from 'vitest';
import { hasNameTags, tagScale } from '../domain/nameTags';
import type { Hotspot } from '../domain/types';

describe('name tags', () => {
  it('shrinks a tag as the picture zooms, so it keeps its size on screen', () => {
    expect(tagScale(1)).toBe(1);
    expect(tagScale(2)).toBe(0.5);
    expect(tagScale(4)).toBe(0.25);
  });

  it('never grows a tag past its normal size, whatever the zoom says', () => {
    expect(tagScale(0.5)).toBe(1);
    expect(tagScale(Number.NaN)).toBe(1);
  });

  it('offers the switch only when a picture has building tags', () => {
    expect(hasNameTags([{ linkType: 'unit' }, { linkType: 'building' }] as Hotspot[])).toBe(true);
    expect(hasNameTags([{ linkType: 'unit' }] as Hotspot[])).toBe(false);
    expect(hasNameTags([])).toBe(false);
  });
});
