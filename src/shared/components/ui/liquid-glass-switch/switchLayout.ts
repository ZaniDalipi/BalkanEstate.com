import type { SwitchOption, SwitchSize } from './switchTypes';

/** Size configurations with generous padding for multi-language support. */
export const SWITCH_SIZES = {
  sm: {
    trackHeight: 40,
    trackPadding: 6,
    orbSize: 48,
    text: 'text-xs',
    iconSize: 'w-3.5 h-3.5',
    gap: 6,
    optionMinWidth: 75,
    optionPaddingX: 16, // Horizontal padding per option
    orbIconSize: 'w-4 h-4',
  },
  md: {
    trackHeight: 48,
    trackPadding: 8,
    orbSize: 56,
    text: 'text-sm',
    iconSize: 'w-4 h-4',
    gap: 8,
    optionMinWidth: 90,
    optionPaddingX: 20, // Horizontal padding per option
    orbIconSize: 'w-5 h-5',
  },
  lg: {
    trackHeight: 56,
    trackPadding: 10,
    orbSize: 68,
    text: 'text-base',
    iconSize: 'w-5 h-5',
    gap: 10,
    optionMinWidth: 110,
    optionPaddingX: 24, // Horizontal padding per option
    orbIconSize: 'w-6 h-6',
  },
};

export type SwitchSizeConfig = (typeof SWITCH_SIZES)[SwitchSize];

/**
 * Each option's width: the label's character count times a rough character
 * width, plus the icon and padding, never below the size's minimum (generous
 * for every language).
 */
export function optionWidthsFor(options: SwitchOption[], size: SwitchSize): number[] {
  const config = SWITCH_SIZES[size];
  return options.map(opt => {
    // Base width calculation: character count * approximate char width + padding
    const charWidth = size === 'sm' ? 7 : size === 'md' ? 8 : 9;
    const estimatedTextWidth = opt.label.length * charWidth;
    const iconWidth = opt.icon ? (size === 'sm' ? 18 : size === 'md' ? 22 : 26) : 0;
    const calculatedWidth = estimatedTextWidth + iconWidth + config.optionPaddingX * 2;

    // Use the larger of calculated width or minimum width
    return Math.max(calculatedWidth, config.optionMinWidth);
  });
}

/** Where the active option starts along the track. */
export function pillLeft(widths: number[], activeIndex: number, trackPadding: number): number {
  let left = trackPadding;
  for (let i = 0; i < activeIndex; i++) {
    left += widths[i];
  }
  return left;
}

/** The orb centred over the active option. */
export function orbLeft(widths: number[], activeIndex: number, trackPadding: number, orbSize: number): number {
  // Center the orb over the option
  const optionCenter = pillLeft(widths, activeIndex, trackPadding) + widths[activeIndex] / 2;
  return optionCenter - orbSize / 2;
}
