import { describe, it, expect } from 'vitest';
import { opensLeftward } from '../../domain/quickFilters/panelAlign';

describe('opensLeftward', () => {
  it('opens rightwards when the panel fits', () => {
    expect(opensLeftward({ left: 500, right: 620 }, 448, 1600)).toBe(false);
  });

  it('opens leftwards when it would run past the right edge', () => {
    expect(opensLeftward({ left: 960, right: 1130 }, 448, 1280)).toBe(true);
  });

  it('stays rightwards when it fits neither way, so its start is never off screen', () => {
    expect(opensLeftward({ left: 20, right: 140 }, 448, 300)).toBe(false);
  });
});
