import { describe, expect, it } from 'vitest';
import { arrowStep, movedPastThreshold, slotAtPoint } from './dragOrder';

const grid = [
  { left: 0, top: 0, width: 100, height: 80 },
  { left: 110, top: 0, width: 100, height: 80 },
  { left: 0, top: 90, width: 100, height: 80 },
];

describe('slotAtPoint', () => {
  it('picks the slot whose centre is nearest', () => {
    expect(slotAtPoint(grid, 10, 10)).toBe(0);
    expect(slotAtPoint(grid, 200, 30)).toBe(1);
    expect(slotAtPoint(grid, 40, 160)).toBe(2);
  });
  it('still picks a slot past the grid\'s edge, and none when empty', () => {
    expect(slotAtPoint(grid, 900, -50)).toBe(1);
    expect(slotAtPoint([], 1, 1)).toBe(-1);
  });
});

describe('arrowStep', () => {
  it('moves back with left/up, forward with right/down, else not at all', () => {
    expect(arrowStep('ArrowLeft')).toBe(-1);
    expect(arrowStep('ArrowUp')).toBe(-1);
    expect(arrowStep('ArrowRight')).toBe(1);
    expect(arrowStep('ArrowDown')).toBe(1);
    expect(arrowStep('Enter')).toBe(0);
  });
});

describe('movedPastThreshold', () => {
  it('ignores a small wobble', () => {
    expect(movedPastThreshold(3, 3)).toBe(false);
    expect(movedPastThreshold(6, 0)).toBe(true);
  });
});
