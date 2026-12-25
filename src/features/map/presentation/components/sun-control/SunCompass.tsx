import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';

/**
 * SunCompass Component
 * Shows cardinal directions and current sun position
 */
export const SunCompass: React.FC<{
  sunAzimuth: number;
  hour: number;
  isNightMode: boolean;
  sunrise: number; // Decimal hours (e.g., 7.12 = 7:07 AM)
  sunset: number;  // Decimal hours (e.g., 19.85 = 7:51 PM)
}> = ({ sunAzimuth, hour, isNightMode, sunrise, sunset }) => {
  // Use actual sunrise/sunset times - sun visible only during daylight
  const isNight = hour < sunrise || hour >= sunset;

  return (
    <div className="relative w-24 h-24">
      {/* Compass background */}
      <div className={`
        absolute inset-0 rounded-full border
        ${isNightMode
          ? 'bg-slate-800/80 border-cyan-500/30'
          : 'bg-white/90 border-neutral-300'
        }
      `}>
        {/* Cardinal direction markers */}
        <div className={`absolute top-0.5 left-1/2 -translate-x-1/2 text-[9px] font-bold ${isNightMode ? 'text-red-400' : 'text-red-600'}`}>N</div>
        <div className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[9px] font-bold ${isNightMode ? 'text-slate-400' : 'text-neutral-600'}`}>S</div>
        <div className={`absolute left-0.5 top-1/2 -translate-y-1/2 text-[9px] font-bold ${isNightMode ? 'text-slate-400' : 'text-neutral-600'}`}>W</div>
        <div className={`absolute right-0.5 top-1/2 -translate-y-1/2 text-[9px] font-bold ${isNightMode ? 'text-slate-400' : 'text-neutral-600'}`}>E</div>

        {/* Compass circle guides */}
        <div className={`absolute inset-3 rounded-full border ${isNightMode ? 'border-slate-700' : 'border-neutral-200'}`} />

        {/* Center point */}
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${isNightMode ? 'bg-cyan-400' : 'bg-primary'}`} />

        {/* Sun/Moon indicator - rotates based on azimuth */}
        <div
          className="absolute top-1/2 left-1/2 w-full h-full"
          style={{
            transform: `translate(-50%, -50%) rotate(${sunAzimuth - 90}deg)`,
            transformOrigin: 'center',
          }}
        >
          {/* Sun/Moon position indicator */}
          <div
            className={`
              absolute left-1/2 -translate-x-1/2
              w-5 h-5 rounded-full flex items-center justify-center text-[10px]
              transition-all duration-300
              ${isNight
                ? 'bg-indigo-900 shadow-md shadow-indigo-500/30'
                : 'bg-gradient-to-br from-yellow-300 to-orange-400 shadow-md shadow-orange-300/50'
              }
            `}
            style={{ top: '4px' }}
          >
            <SoftIcon name={isNight ? 'moon' : 'sun'} className="w-4 h-4" />
          </div>

          {/* Direction line from center to sun */}
          <div
            className={`
              absolute left-1/2 -translate-x-1/2 w-0.5 h-7
              ${isNight
                ? 'bg-gradient-to-t from-transparent to-indigo-400/50'
                : 'bg-gradient-to-t from-transparent to-orange-400/50'
              }
            `}
            style={{ top: '22px' }}
          />
        </div>
      </div>
    </div>
  );
};
