import { describe, expect, it } from 'vitest';
import { rovingIndex } from '../../domain/rovingIndex';

describe('rovingIndex', () => {
  it('moves forward with Down and Right, wrapping at the end', () => {
    expect(rovingIndex('ArrowDown', 0, 3)).toBe(1);
    expect(rovingIndex('ArrowRight', 2, 3)).toBe(0);
  });

  it('moves back with Up and Left, wrapping at the start', () => {
    expect(rovingIndex('ArrowUp', 2, 3)).toBe(1);
    expect(rovingIndex('ArrowLeft', 0, 3)).toBe(2);
  });

  it('jumps to the ends with Home and End', () => {
    expect(rovingIndex('Home', 2, 3)).toBe(0);
    expect(rovingIndex('End', 0, 3)).toBe(2);
  });

  it('leaves other keys and empty lists alone', () => {
    expect(rovingIndex('Enter', 0, 3)).toBeNull();
    expect(rovingIndex('ArrowDown', 0, 0)).toBeNull();
  });
});
