import React from 'react';
import { SoftIcon } from '@/src/shared/illustrations';
import { SEASONS } from './seasons';
import type { SunControlState } from './useSunControl';

interface Props { state: SunControlState; isNightMode: boolean }

/** The phone panel: slider, sunrise/noon/sunset/play and the seasons. */
export const CompactSunPanel: React.FC<Props> = ({ state, isNightMode }) => {
  const { hour, setHour, isPlaying, setIsPlaying, selectedSeason, setSelectedSeason, timePeriod, sunriseSunset, setTime } = state;
  return (
    <div className="mt-3 space-y-3">
      {/* Time slider - larger for easier touch */}
      <div className="px-1">
        <input
          type="range"
          min="0"
          max="23"
          value={hour}
          onChange={(e) => {
            setIsPlaying(false);
            setHour(parseInt(e.target.value));
          }}
          className={`
                  w-full h-2 rounded-full appearance-none cursor-pointer
                  ${isNightMode
                    ? 'bg-slate-700 [&::-webkit-slider-thumb]:bg-cyan-400'
                    : 'bg-neutral-200 [&::-webkit-slider-thumb]:bg-primary'
                  }
                  [&::-webkit-slider-thumb]:appearance-none
                  [&::-webkit-slider-thumb]:w-5
                  [&::-webkit-slider-thumb]:h-5
                  [&::-webkit-slider-thumb]:rounded-full
                  [&::-webkit-slider-thumb]:cursor-pointer
                  [&::-webkit-slider-thumb]:shadow-md
                  [&::-webkit-slider-thumb]:border-2
                  [&::-webkit-slider-thumb]:border-white
                `}
        />
      </div>

      {/* Quick buttons row - larger touch targets */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => setTime(Math.round(sunriseSunset.sunrise))}
          className={`flex-1 p-2.5 rounded-xl text-base transition-all active:scale-95 ${timePeriod === 'dawn' ? 'bg-orange-400 text-white shadow-md' : isNightMode ? 'bg-slate-800 text-slate-300' : 'bg-neutral-100'}`}
        >
          <SoftIcon name="sunrise" className="w-5 h-5 mx-auto" />
        </button>
        <button
          onClick={() => setTime(12)}
          className={`flex-1 p-2.5 rounded-xl text-base transition-all active:scale-95 ${timePeriod === 'noon' ? 'bg-yellow-400 text-slate-800 shadow-md' : isNightMode ? 'bg-slate-800 text-slate-300' : 'bg-neutral-100'}`}
        >
          <SoftIcon name="sun" className="w-5 h-5 mx-auto" />
        </button>
        <button
          onClick={() => setTime(Math.round(sunriseSunset.sunset))}
          className={`flex-1 p-2.5 rounded-xl text-base transition-all active:scale-95 ${timePeriod === 'sunset' ? 'bg-orange-500 text-white shadow-md' : isNightMode ? 'bg-slate-800 text-slate-300' : 'bg-neutral-100'}`}
        >
          <SoftIcon name="sunset" className="w-5 h-5 mx-auto" />
        </button>
        <button
          onClick={() => setIsPlaying(!isPlaying)}
          className={`flex-1 p-2.5 rounded-xl text-base transition-all active:scale-95 ${isPlaying ? 'bg-cyan-500 text-white shadow-md' : isNightMode ? 'bg-slate-800 text-slate-300' : 'bg-neutral-100'}`}
        >
          {isPlaying ? '⏸️' : '▶️'}
        </button>
      </div>

      {/* Season row - larger touch targets */}
      <div className="flex items-center gap-1">
        {SEASONS.map((season) => (
          <button
            key={season.id}
            onClick={() => setSelectedSeason(season.id)}
            className={`flex-1 p-2 rounded-xl text-base transition-all active:scale-95 ${
                    selectedSeason === season.id
                      ? isNightMode ? 'bg-cyan-500/30 border-2 border-cyan-500/50 shadow-md' : 'bg-primary/20 border-2 border-primary/50 shadow-md'
                      : isNightMode ? 'bg-slate-800' : 'bg-neutral-100'
                  }`}
          >
            <SoftIcon name={season.icon} className="w-5 h-5 mx-auto" />
          </button>
        ))}
      </div>
    </div>
  );
};
