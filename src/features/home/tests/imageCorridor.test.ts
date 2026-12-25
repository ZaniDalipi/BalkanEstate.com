import { describe, expect, it } from 'vitest';
import {
  CORRIDOR_PATH,
  cardLift,
  corridorKeyframes,
  nextSlotPicture,
  seedSlots,
  slotPicture,
} from '../domain/imageCorridor';

describe('image corridor rules', () => {
  it('starts slot s on picture s and moves it on by the number of slots each lap', () => {
    expect(seedSlots(4)).toEqual([0, 1, 2, 3]);
    expect(nextSlotPicture(1, 4, 9)).toBe(5);
    expect(nextSlotPicture(5, 4, 9)).toBe(0);
  });

  it('reads the picture a slot shows, wrapping and tolerating an empty list', () => {
    expect(slotPicture([0, 5], 1, 9)).toBe(5);
    expect(slotPicture([0, 5], 1, 3)).toBe(2);
    expect(slotPicture([], 3, 0)).toBe(0);
  });

  it('lifts a card in proportion to its depth and pulls it back toward the axis', () => {
    // The values the corridor gave before the split (pinned by its characterization test).
    expect(cardLift(120, -30, 400, 46 / 2.6, 3)).toBe('-94.08px 23.52px 313.59px');
    expect(cardLift(0, 0, 100, 1, 3)).toBe('0.00px 0.00px 0.00px');
  });

  it('traces the path in mirrored keyframes, one stop per step', () => {
    const p = { ...CORRIDOR_PATH, stops: 2 };
    const right = corridorKeyframes(1, 'r', p);
    const left = corridorKeyframes(-1, 'l', p);
    expect(right.startsWith('@keyframes r{0.00%{transform:translate3d(-11.00cqw,0,')).toBe(true);
    expect(right.match(/%\{/g)).toHaveLength(3);
    expect(left).toContain('100.00%{transform:translate3d(-44.00cqw,0,');
    expect(right).toContain('rotateY(-28.00deg)');
    expect(left).toContain('rotateY(28.00deg)');
  });
});
