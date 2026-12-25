import { describe, expect, it } from 'vitest';
import { SWITCH_SIZES, optionWidthsFor, orbLeft, pillLeft } from '../liquid-glass-switch/switchLayout';

describe('glass switch layout', () => {
  it('sizes an option from its label and icon, never below the minimum', () => {
    const options = [
      { value: 'a', label: 'A' },
      { value: 'b', label: 'A much longer label', icon: 'x' },
    ];
    expect(optionWidthsFor(options, 'md')).toEqual([SWITCH_SIZES.md.optionMinWidth, 19 * 8 + 22 + 40]);
    expect(optionWidthsFor(options, 'sm')[1]).toBe(19 * 7 + 18 + 32);
    expect(optionWidthsFor(options, 'lg')[1]).toBe(19 * 9 + 26 + 48);
  });

  it('places the pill at the active option and centres the orb over it', () => {
    const widths = [100, 140, 90];
    expect(pillLeft(widths, 0, 8)).toBe(8);
    expect(pillLeft(widths, 2, 8)).toBe(248);
    expect(orbLeft(widths, 1, 8, 56)).toBe(8 + 100 + 70 - 28);
  });
});
