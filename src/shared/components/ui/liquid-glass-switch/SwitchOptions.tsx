import React from 'react';
import type { SwitchOption, SwitchVariant } from './switchTypes';
import type { SwitchSizeConfig } from './switchLayout';

interface SwitchOptionsProps {
  options: SwitchOption[];
  shownValue: string;
  optionWidths: number[];
  config: SwitchSizeConfig;
  variant: SwitchVariant;
  onSelect: (value: string) => void;
}

/** The option buttons inside the track (tabs named after their labels). */
export const SwitchOptions: React.FC<SwitchOptionsProps> = ({ options, shownValue, optionWidths, config, variant, onSelect }) => (
    <div
      className="flex items-center w-full relative z-10"
      style={{ padding: `0 ${config.trackPadding}px` }}
    >
      {options.map((option, index) => {
        const isActive = option.value === shownValue;

        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-label={option.label}
            onClick={() => onSelect(option.value)}
            className={`
                  relative z-20 flex items-center justify-center font-semibold
                  touch-manipulation [-webkit-tap-highlight-color:transparent] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 rounded-full
                  transition-[opacity,color] duration-300 ease-out motion-reduce:transition-none
                  ${config.text}
                  ${variant === 'orb'
                    ? (isActive ? 'opacity-0' : 'text-neutral-500 hover:text-neutral-600')
                    : (isActive ? 'text-gray-900' : 'text-neutral-500 hover:text-neutral-700')
                  }
                `}
            style={{
              width: optionWidths[index],
              gap: config.gap,
              paddingLeft: config.optionPaddingX / 2,
              paddingRight: config.optionPaddingX / 2,
            }}
          >
            {option.icon && (
              <span
                className={`flex-shrink-0 ${config.iconSize}`}
                style={{ color: 'inherit' }}
              >
                {option.icon}
              </span>
            )}
            <span className="whitespace-nowrap overflow-hidden text-ellipsis">{option.label}</span>
          </button>
        );
      })}
    </div>
);
