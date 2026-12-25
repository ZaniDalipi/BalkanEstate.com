// LiquidGlassSwitch Component
// Beautiful liquid glass style toggle switch inspired by Dribbble design
// https://dribbble.com/shots/26295473-Liquid-Glass-Switch

import React from 'react';
import type { SwitchOption, SwitchSize, SwitchVariant } from './liquid-glass-switch/switchTypes';
import { SWITCH_SIZES, optionWidthsFor, orbLeft, pillLeft } from './liquid-glass-switch/switchLayout';
import { useShownValue } from './liquid-glass-switch/useShownValue';
import { SwitchOptions } from './liquid-glass-switch/SwitchOptions';
import { GlassOrb } from './liquid-glass-switch/GlassOrb';

interface LiquidGlassSwitchProps {
  options: SwitchOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  size?: SwitchSize;
  variant?: SwitchVariant; // 'orb' shows the blue ball, 'pill' just highlights active with white background
}

/**
 * LiquidGlassSwitch Component
 *
 * A beautiful toggle switch with liquid glass styling.
 * - variant='orb': Shows a circular glass orb indicator (default)
 * - variant='pill': Shows a clean pill highlight without the orb
 */
export const LiquidGlassSwitch: React.FC<LiquidGlassSwitchProps> = ({
  options,
  value,
  onChange,
  className = '',
  size = 'md',
  variant = 'orb',
}) => {
  const { shownValue, select } = useShownValue(value, onChange);

  const activeIndex = Math.max(0, options.findIndex((opt) => opt.value === shownValue));
  const config = SWITCH_SIZES[size];
  const optionWidths = optionWidthsFor(options, size);

  const trackWidth = optionWidths.reduce((a, b) => a + b, 0) + config.trackPadding * 2;

  // For pill variant, use a simpler container height
  const containerHeight = variant === 'pill' ? config.trackHeight : config.orbSize;

  return (
    <div
      // touch-manipulation: two quick taps must switch twice, never zoom the
      // page (iOS double-tap zoom). No grey tap flash behind the orb either.
      className={`relative inline-flex items-center touch-manipulation select-none [-webkit-tap-highlight-color:transparent] ${className}`}
      style={{
        width: trackWidth,
        height: containerHeight,
      }}
    >
      {/* Track / Pill container */}
      <div
        className="absolute left-0 right-0 flex items-center rounded-full bg-gradient-to-b from-neutral-100/98 to-neutral-200/95 backdrop-blur-xl border border-white/40"
        style={{
          height: config.trackHeight,
          top: '50%',
          transform: 'translateY(-50%)',
          boxShadow: `
            0 2px 12px rgba(0,0,0,0.08),
            0 4px 20px rgba(0,0,0,0.04),
            inset 0 2px 6px rgba(0,0,0,0.06),
            inset 0 -2px 4px rgba(255,255,255,0.9)
          `,
        }}
      >
        {/* Sliding Pill Highlight (for pill variant) */}
        {variant === 'pill' && (
          <div
            className="absolute left-0 rounded-full bg-white shadow-md transition-[transform,width] duration-300 ease-out motion-reduce:transition-none"
            style={{
              height: config.trackHeight - config.trackPadding * 2,
              width: optionWidths[activeIndex],
              transform: `translate3d(${pillLeft(optionWidths, activeIndex, config.trackPadding)}px, 0, 0)`,
              top: config.trackPadding,
              willChange: 'transform',
            }}
          />
        )}

        {/* Option labels inside track */}
        <SwitchOptions
          options={options}
          shownValue={shownValue}
          optionWidths={optionWidths}
          config={config}
          variant={variant}
          onSelect={select}
        />

        {/* Track inner highlight */}
        <div className="absolute inset-x-3 top-[1px] h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent pointer-events-none rounded-full" />
      </div>

      {/* Sliding Glass Orb - only for orb variant */}
      {variant === 'orb' && (
        <GlassOrb
          options={options}
          activeIndex={activeIndex}
          left={orbLeft(optionWidths, activeIndex, config.trackPadding, config.orbSize)}
          config={config}
        />
      )}
    </div>
  );
};

export default LiquidGlassSwitch;
