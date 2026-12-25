// SunPositionControl Component
// Allows users to see building shadows at different times of day
// Includes sun compass showing cardinal directions - important for property orientation

import React from 'react';
import { type Season } from '../../domain/sunArc';
import { useSunControl } from './sun-control/useSunControl';
import { SunCompass } from './sun-control/SunCompass';
import { CompactSunControl } from './sun-control/CompactSunControl';
import { SunControlSummary } from './sun-control/SunControlSummary';
import { SunDirectionInfo } from './sun-control/SunDirectionInfo';
import { SunTimeSlider } from './sun-control/SunTimeSlider';
import { SunQuickTimes } from './sun-control/SunQuickTimes';
import { SeasonPicker } from './sun-control/SeasonPicker';

interface SunPositionControlProps {
  onDateTimeChange: (dateTime: Date) => void;
  onSeasonChange?: (season: Season) => void;
  isNightMode: boolean;
  enabled: boolean;
  latitude?: number; // For accurate sun position calculation
  compact?: boolean; // For mobile compact mode
}

/**
 * SunPositionControl Component
 *
 * Real estate feature: See how shadows fall at different times
 * - Slider to adjust time of day
 * - Sun compass showing current sun direction (N/S/E/W)
 * - Quick buttons for sunrise, noon, sunset
 * - Play animation to see shadow movement through the day
 * - Helps buyers understand:
 *   - Sunlight exposure of properties
 *   - Window orientation (south-facing = more sun)
 *   - Morning vs afternoon sun
 */
const SunPositionControl: React.FC<SunPositionControlProps> = ({
  onDateTimeChange,
  onSeasonChange,
  isNightMode,
  enabled,
  latitude = 42, // Default to Balkans latitude
  compact = false, // Compact mode for mobile
}) => {
  const state = useSunControl({ onDateTimeChange, onSeasonChange, enabled, latitude });
  const { hour, isExpanded, sunAzimuth, sunriseSunset } = state;

  if (!enabled) return null;

  // Compact mode for mobile - larger UI for better touch interaction
  if (compact) {
    return <CompactSunControl state={state} isNightMode={isNightMode} />;
  }

  // Full mode for desktop
  return (
    <div className={`
      w-[200px] max-w-[calc(100vw-2rem)]
      ${isNightMode ? 'bg-slate-900/95' : 'bg-white/95'}
      backdrop-blur-sm rounded-xl shadow-lg border
      ${isNightMode ? 'border-cyan-500/30' : 'border-neutral-200'}
      transition-all duration-300
      ${isExpanded ? 'p-3' : 'p-2'}
    `}>
      {/* Collapsed view - compact time and compass direction */}
      <SunControlSummary state={state} isNightMode={isNightMode} />

      {/* Expanded view - full controls with compass */}
      {isExpanded && (
        <div className="mt-3 space-y-3">
          {/* Sun Compass - smaller */}
          <div className="flex justify-center">
            <SunCompass sunAzimuth={sunAzimuth} hour={hour} isNightMode={isNightMode} sunrise={sunriseSunset.sunrise} sunset={sunriseSunset.sunset} />
          </div>

          <SunDirectionInfo state={state} isNightMode={isNightMode} />

          <SunTimeSlider state={state} isNightMode={isNightMode} />

          {/* Quick time buttons - use actual sunrise/sunset times */}
          <SunQuickTimes state={state} isNightMode={isNightMode} />

          {/* Season selector */}
          <SeasonPicker state={state} isNightMode={isNightMode} />
        </div>
      )}
    </div>
  );
};

export default SunPositionControl;
