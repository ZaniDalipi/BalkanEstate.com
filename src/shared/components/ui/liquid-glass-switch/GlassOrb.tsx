import React from 'react';
import type { SwitchOption } from './switchTypes';
import type { SwitchSizeConfig } from './switchLayout';

interface GlassOrbProps {
  options: SwitchOption[];
  activeIndex: number;
  left: number;
  config: SwitchSizeConfig;
}

/** The blue glass orb that slides over the active option, crossfading its icon. */
export const GlassOrb: React.FC<GlassOrbProps> = ({ options, activeIndex, left, config }) => (
    <div
      className="absolute left-0 top-0 pointer-events-none transition-transform duration-[450ms] ease-[cubic-bezier(0.32,1.25,0.5,1)] motion-reduce:transition-none"
      style={{
        width: config.orbSize,
        height: config.orbSize,
        transform: `translate3d(${left}px, 0, 0)`,
        willChange: 'transform',
        backfaceVisibility: 'hidden',
        zIndex: 10,
      }}
    >
      {/* Main orb body with 3D glass effect */}
      <div
        className="absolute inset-0 rounded-full overflow-hidden"
        style={{
          background: `
                linear-gradient(145deg,
                  rgba(99,130,255,0.95) 0%,
                  rgba(59,130,246,0.98) 50%,
                  rgba(37,99,235,1) 100%
                )
              `,
          boxShadow: `
                0 6px 24px rgba(59,130,246,0.55),
                0 12px 40px rgba(59,130,246,0.35),
                0 2px 8px rgba(0,0,0,0.2),
                inset 0 2px 4px rgba(255,255,255,0.25),
                inset 0 -3px 6px rgba(0,0,0,0.15)
              `,
        }}
      >
        {/* Glass shine - top curved reflection */}
        <div
          className="absolute"
          style={{
            top: '6%',
            left: '12%',
            width: '76%',
            height: '45%',
            background: `
                  radial-gradient(ellipse 100% 100% at 50% 0%,
                    rgba(255,255,255,0.45) 0%,
                    rgba(255,255,255,0.15) 40%,
                    transparent 70%
                  )
                `,
            borderRadius: '50% 50% 40% 40%',
          }}
        />

        {/* Secondary reflection - bottom edge */}
        <div
          className="absolute"
          style={{
            bottom: '8%',
            left: '20%',
            width: '60%',
            height: '20%',
            background: 'linear-gradient(0deg, rgba(255,255,255,0.12) 0%, transparent 100%)',
            borderRadius: '40% 40% 50% 50%',
          }}
        />
      </div>

      {/* Outer rim highlight */}
      <div
        className="absolute inset-0 rounded-full pointer-events-none"
        style={{
          border: '1.5px solid rgba(255,255,255,0.25)',
          background: 'transparent',
        }}
      />

      {/* Content inside orb - every icon stays mounted and crossfades, so
          nothing re-renders or re-rasterises mid-slide */}
      <div className="absolute inset-0 z-10">
        {options.map((option, index) => option.icon && (
          <span
            key={option.value}
            className={`absolute inset-0 m-auto ${config.orbIconSize} text-white [&>svg]:w-full [&>svg]:h-full transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none`}
            style={{
              opacity: index === activeIndex ? 1 : 0,
              transform: index === activeIndex ? 'scale(1)' : 'scale(0.6)',
              filter: 'drop-shadow(0 0 10px rgba(255,255,255,0.6)) drop-shadow(0 2px 4px rgba(0,0,0,0.2))',
            }}
          >
            {option.icon}
          </span>
        ))}
      </div>
    </div>
);
