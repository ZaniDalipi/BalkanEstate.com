import React, { memo } from 'react';
import type { SunColorType } from '../../../domain/sunArc';

// Static ray angles - calculated once
const SUN_RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);

/**
 * Sun rays component - memoized to prevent re-renders
 */
export const SunRays = memo(({ colors, isGoldenHour }: { colors: SunColorType; isGoldenHour: boolean }) => (
  <div className="absolute inset-0 animate-spin" style={{ animationDuration: '60s' }}>
    {SUN_RAY_ANGLES.map((angle) => (
      <div
        key={angle}
        className="absolute"
        style={{
          width: '2px',
          height: isGoldenHour ? '18px' : '14px',
          left: '50%',
          top: '50%',
          background: `linear-gradient(to top, ${colors.rays} 0%, transparent 100%)`,
          transform: `translate(-50%, -100%) rotate(${angle}deg)`,
          transformOrigin: 'center bottom',
        }}
      />
    ))}
  </div>
));
SunRays.displayName = 'SunRays';
